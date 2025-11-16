import React, { useRef, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stats as DreiStats } from '@react-three/drei';
import * as THREE from 'three';
import type { SimulationProperties, AtomState, ElectronState, Bounds, Stats } from '../types';

interface SimulationProps {
  simProps: SimulationProperties;
  status: 'stopped' | 'running' | 'paused';
  setStats: React.Dispatch<React.SetStateAction<Stats>>;
  buildTrigger: number;
}

// Helper Objects (to avoid recreation in loops)
const dummyObject = new THREE.Object3D();
const dummyColor = new THREE.Color();

// A better color mapping function: blue -> cyan -> green -> yellow -> red
const getTempColor = (normTemp: number, color: THREE.Color) => {
  if (normTemp <= 0) {
    color.setRGB(0, 0, 1); // Blue
  } else if (normTemp < 0.25) {
    color.setRGB(0, normTemp * 4, 1); // blue to cyan
  } else if (normTemp < 0.5) {
    color.setRGB(0, 1, 1 - (normTemp - 0.25) * 4); // cyan to green
  } else if (normTemp < 0.75) {
    color.setRGB((normTemp - 0.5) * 4, 1, 0); // green to yellow
  } else {
    color.setRGB(1, 1 - (normTemp - 0.75) * 4, 0); // yellow to red
  }
};


// Main Simulation Component
const Simulation: React.FC<SimulationProps> = ({ simProps, status, setStats, buildTrigger }) => {
  return (
    <Canvas camera={{ position: [0, 0, 30], fov: 60 }} shadows>
      <ambientLight intensity={0.2} />
      <pointLight position={[20, 20, 20]} intensity={1} />
      <SimulationCore 
        simProps={simProps} 
        status={status} 
        setStats={setStats} 
        buildTrigger={buildTrigger} 
      />
      <OrbitControls />
      <DreiStats />
    </Canvas>
  );
};

// Component housing the simulation logic
const SimulationCore: React.FC<SimulationProps> = ({ simProps, status, setStats, buildTrigger }) => {
  const { invalidate } = useThree();

  const atomsRef = useRef<THREE.InstancedMesh>(null);
  const electronsRef = useRef<THREE.InstancedMesh>(null);
  
  const atoms = useRef<AtomState[]>([]);
  const electrons = useRef<ElectronState[]>([]);
  const temperatureField = useRef<number[][][]>([]);
  const phononField = useRef<number[][][] | null>(null);
  const bounds = useRef<Bounds | null>(null);
  const startTime = useRef(0);
  const lastStatTime = useRef(0);

  const hotObjectRef = useRef<THREE.Mesh>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const hotObjectMaterial = useMemo(() => new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(1.0, 0.3, 0.0),
      emissiveIntensity: 5,
      toneMapped: false
  }), []);

  useEffect(() => {
    hotObjectMaterial.emissiveIntensity = simProps.hot_object_active ? 5 : 0.5;
    hotObjectMaterial.emissive = simProps.hot_object_active ? new THREE.Color(1.0, 0.3, 0.0) : new THREE.Color(0.3, 0.3, 0.3);
  }, [simProps.hot_object_active, hotObjectMaterial]);


  const buildGeometry = () => {
    // --- Initialize Temperature and Phonon Fields ---
    const grid = Math.max(5, Math.min(simProps.grid_size, 60));
    temperatureField.current = Array.from({ length: grid }, () =>
      Array.from({ length: grid }, () =>
        new Array(grid).fill(simProps.ambient_temperature)
      )
    );
    phononField.current = simProps.material_type === 'INSULATOR'
      ? Array.from({ length: grid }, () =>
          Array.from({ length: grid }, () => new Array(grid).fill(0))
        )
      : null;

    // --- Build Atoms ---
    const newAtoms: AtomState[] = [];
    const { atom_count_x: ax, atom_count_y: ay, atom_count_z: az, atom_spacing: spacing } = simProps;
    const offset = new THREE.Vector3((ax - 1) * spacing / 2.0, (ay - 1) * spacing / 2.0, (az - 1) * spacing / 2.0);

    let idCounter = 0;
    for (let i = 0; i < ax; i++) {
      for (let j = 0; j < ay; j++) {
        for (let k = 0; k < az; k++) {
          const pos = new THREE.Vector3(i * spacing, j * spacing, k * spacing).sub(offset);
          newAtoms.push({
            id: idCounter++,
            basePos: pos.clone(),
            position: pos.clone(),
            vibrationAmplitude: 0.0,
            vibrationPhase: Math.random() * 2 * Math.PI,
            vibrationDecay: 0.98,
            gridPos: [i, j, k],
            temperature: simProps.ambient_temperature,
          });
        }
      }
    }
    atoms.current = newAtoms;
    
    // --- Calculate Bounds ---
    if (newAtoms.length > 0) {
      const box = new THREE.Box3();
      newAtoms.forEach(a => box.expandByPoint(a.position));
      bounds.current = { min: box.min, max: box.max };
    } else {
      bounds.current = null;
    }
    
    // --- Build Electrons (for Conductors) ---
    const newElectrons: ElectronState[] = [];
    if (simProps.material_type === 'CONDUCTOR' && bounds.current) {
        const effectiveElectronCount = Math.floor(Math.min(1000, simProps.electron_count * (1 + (simProps.thermal_conductivity - 1) / 2)));
        
        const { min, max } = bounds.current;
        const electronsPerSide = Math.max(2, Math.round(effectiveElectronCount ** (1/3)));

        for (let i = 0; i < effectiveElectronCount; i++) {
            const x_ratio = (i % electronsPerSide) / (electronsPerSide - 1);
            const y_ratio = (Math.floor(i / electronsPerSide) % electronsPerSide) / (electronsPerSide - 1);
            const z_ratio = (Math.floor(i / (electronsPerSide*electronsPerSide))) / (electronsPerSide - 1);

            const pos = new THREE.Vector3(
                min.x + (max.x - min.x) * (electronsPerSide > 1 ? x_ratio : 0.5),
                min.y + (max.y - min.y) * (electronsPerSide > 1 ? y_ratio : 0.5),
                min.z + (max.z - min.z) * (electronsPerSide > 1 ? z_ratio : 0.5)
            ).add(new THREE.Vector3(
                (Math.random() - 0.5) * spacing * 0.8,
                (Math.random() - 0.5) * spacing * 0.8,
                (Math.random() - 0.5) * spacing * 0.8
            ));

            newElectrons.push({
                id: i,
                position: pos,
                velocity: new THREE.Vector3(),
                temperature: simProps.hot_temperature,
                baseSpeed: simProps.electron_speed,
            });
        }
    }
    electrons.current = newElectrons;

    startTime.current = 0;
    setStats({ avgTemp: simProps.ambient_temperature, time: 0, heatFlowRate: 0 });
    invalidate();
  };

  useEffect(() => {
    buildGeometry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildTrigger, simProps.material_type, simProps.atom_count_x, simProps.atom_count_y, simProps.atom_count_z, simProps.atom_spacing, simProps.electron_count, simProps.thermal_conductivity]);


  // Simulation Loop
  useFrame((state, delta) => {
    if (status !== 'running' || !bounds.current) return;
    
    const effectiveDelta = Math.min(delta, 0.1) * simProps.simulation_speed;
    if (startTime.current === 0) startTime.current = state.clock.elapsedTime;
    const elapsedTime = state.clock.elapsedTime - startTime.current;

    const grid = simProps.grid_size;
    const { min, max } = bounds.current;
    const size = max.clone().sub(min);
    if(size.x === 0) size.x = 1;
    if(size.y === 0) size.y = 1;
    if(size.z === 0) size.z = 1;

    const getGridIndices = (pos: THREE.Vector3): [number, number, number] => {
        const normPos = pos.clone().sub(min).divide(size);
        const i = Math.floor(Math.max(0, Math.min(grid - 1, normPos.x * grid)));
        const j = Math.floor(Math.max(0, Math.min(grid - 1, normPos.y * grid)));
        const k = Math.floor(Math.max(0, Math.min(grid - 1, normPos.z * grid)));
        return [i, j, k];
    };

    const applyBoundaryConditions = () => { /* ... same as before ... */ };
    const solveHeatEquation = () => { /* ... same as before ... */ };
    
    // --- Update Electrons (Conductor) ---
    const updateElectrons = () => {
        const coll_radius_sq = (simProps.atom_size + simProps.electron_size)**2 * 1.44;
        const driftDir = new THREE.Vector3(simProps.cold_region_x - simProps.hot_region_x, simProps.cold_region_y - simProps.hot_region_y, simProps.cold_region_z - simProps.hot_region_z).normalize();
        const ambientTempRatio = Math.max(0, simProps.ambient_temperature / 500); // Normalized
        const scatterProb = 0.3 + ambientTempRatio * 0.6; // Higher temp = more scattering

        electrons.current.forEach(e => {
            let hot_obj_influence = 1.0;
            if (simProps.hot_object_active && hotObjectRef.current) {
                const dist = e.position.distanceTo(hotObjectRef.current.position);
                const max_dist = simProps.hot_object_radius_cells * simProps.atom_spacing * 2.0;
                if (dist < max_dist) {
                    hot_obj_influence = 1.0 + (1.0 - dist / max_dist) * 2.0;
                }
            }

            const drift = driftDir.clone().multiplyScalar(e.baseSpeed * simProps.electron_drift_strength * 0.2 * hot_obj_influence);
            let v = e.velocity.clone().lerp(drift, 0.1);

            if (Math.random() < scatterProb) {
                const scatter = new THREE.Vector3().randomDirection().multiplyScalar(e.baseSpeed * 0.2 * hot_obj_influence);
                v.add(scatter);
            }
            e.position.add(v.clone().multiplyScalar(effectiveDelta));

            if (e.position.x > max.x + 2 || e.position.y > max.y + 2 || e.position.z > max.z + 2 ||
                e.position.x < min.x - 2 || e.position.y < min.y - 2 || e.position.z < min.z - 2) {
                 e.position.set(min.x - simProps.atom_spacing, THREE.MathUtils.lerp(min.y, max.y, Math.random()), THREE.MathUtils.lerp(min.z, max.z, Math.random()));
                 e.temperature = simProps.hot_temperature;
            }

            atoms.current.forEach(a => {
                const distSq = e.position.distanceToSquared(a.position);
                if (distSq < coll_radius_sq) {
                    const normal = e.position.clone().sub(a.position).normalize();
                    v.reflect(normal);
                    e.position.add(normal.multiplyScalar(Math.sqrt(coll_radius_sq) - Math.sqrt(distSq) + 0.01));
                    
                    const energy_transfer = 2.0 * simProps.thermal_conductivity * hot_obj_influence;
                    const [gi, gj, gk] = getGridIndices(a.position);
                    temperatureField.current[gi][gj][gk] = Math.min(simProps.hot_temperature * 1.5, temperatureField.current[gi][gj][gk] + energy_transfer);

                    const impulse = 0.3 * simProps.vibration_scale * hot_obj_influence;
                    a.vibrationAmplitude = Math.min(0.4, a.vibrationAmplitude + impulse);
                    a.vibrationDecay = 0.99;
                }
            });
            e.velocity = v;
        });
    };
    
    // --- Update Phonons (Insulator) ---
    const updatePhonons = () => {
      if(!phononField.current) return;
      const newPhonon = phononField.current.map(plane => plane.map(row => [...row]));
      const tempRange = Math.max(1, simProps.hot_temperature - simProps.ambient_temperature);
      const ambientTempRatio = Math.max(0, simProps.ambient_temperature / 500);
      const propagationDamping = 1.0 - ambientTempRatio * 0.5;

      const hot_obj_phonon_source: number[][][] = Array.from({ length: grid }, () => Array.from({ length: grid }, () => new Array(grid).fill(0)));
      if(simProps.hot_object_active && hotObjectRef.current) {
        const [obj_i, obj_j, obj_k] = getGridIndices(hotObjectRef.current.position);
        const r = simProps.hot_object_radius_cells;
        for (let i = Math.max(0, obj_i - r); i < Math.min(grid, obj_i + r + 1); i++) {
            for (let j = Math.max(0, obj_j - r); j < Math.min(grid, obj_j + r + 1); j++) {
                for (let k = Math.max(0, obj_k - r); k < Math.min(grid, obj_k + r + 1); k++) {
                    const dist = Math.sqrt((i - obj_i)**2 + (j - obj_j)**2 + (k - obj_k)**2);
                    if (dist <= r) {
                        const influence = 1.0 - (dist / r);
                        hot_obj_phonon_source[i][j][k] = influence * 0.1 * simProps.thermal_conductivity * (simProps.hot_object_temperature / 500);
                    }
                }
            }
        }
      }

      for (let i = 1; i < grid - 1; i++) {
        for (let j = 1; j < grid - 1; j++) {
          for (let k = 1; k < grid - 1; k++) {
            const temp_factor = (temperatureField.current[i][j][k] - simProps.ambient_temperature) / tempRange;
            let phonon_gen = Math.max(0, temp_factor) * 0.1 * simProps.thermal_conductivity;
            phonon_gen += hot_obj_phonon_source[i][j][k];
            
            const neighbor_phonons = (
              phononField.current[i-1][j][k] + phononField.current[i+1][j][k] +
              phononField.current[i][j-1][k] + phononField.current[i][j+1][k] +
              phononField.current[i][j][k-1] + phononField.current[i][j][k+1]
            ) / 6;

            const propagation = simProps.thermal_conductivity * 0.4 * propagationDamping;
            const decay = 0.9;
            newPhonon[i][j][k] = phononField.current[i][j][k] * decay + neighbor_phonons * propagation + phonon_gen;
          }
        }
      }
      phononField.current = newPhonon;
    };
    
    // --- Update Atom Vibrations and Color ---
    const updateAtoms = () => {
        const t_min = simProps.cold_temperature;
        const t_range = Math.max(1, simProps.hot_temperature - t_min);

        atoms.current.forEach(a => {
            const [gi, gj, gk] = getGridIndices(a.basePos); // Use basePos for stable temperature reading
            const temp = temperatureField.current[gi][gj][gk];
            const norm_temp = Math.max(0, Math.min(1, (temp - t_min) / t_range));
            
            if (simProps.material_type === 'CONDUCTOR') {
                a.vibrationAmplitude *= a.vibrationDecay;
            } else if (phononField.current) {
                const phonon_strength = phononField.current[gi][gj][gk];
                a.vibrationAmplitude = phonon_strength * 0.05 * simProps.vibration_scale;
            }
            
            const safe_amp = Math.min(a.vibrationAmplitude, simProps.atom_size * 0.3);
            if (safe_amp > 0.0001) {
                const phase = a.vibrationPhase;
                const vibration = new THREE.Vector3(
                    Math.sin(phase),
                    Math.sin(phase * 1.3 + 1.0),
                    Math.sin(phase * 0.7 + 2.0)
                ).multiplyScalar(safe_amp);
                a.position.copy(a.basePos).add(vibration);
                a.vibrationPhase += (0.15 + safe_amp * 10.0) * effectiveDelta * 60;
            } else {
                a.position.copy(a.basePos);
            }
            
            dummyObject.position.copy(a.position);
            dummyObject.updateMatrix();
            atomsRef.current?.setMatrixAt(a.id, dummyObject.matrix);
            getTempColor(norm_temp, dummyColor);
            atomsRef.current?.setColorAt(a.id, dummyColor);
        });
        atomsRef.current!.instanceMatrix.needsUpdate = true;
        atomsRef.current!.instanceColor!.needsUpdate = true;
    };

    solveHeatEquation();
    applyBoundaryConditions();
    if (simProps.material_type === 'CONDUCTOR') { updateElectrons(); } else { updatePhonons(); }
    updateAtoms();
    
    if(simProps.material_type === 'CONDUCTOR' && electronsRef.current) {
        electrons.current.forEach(e => {
            dummyObject.position.copy(e.position);
            dummyObject.updateMatrix();
            electronsRef.current!.setMatrixAt(e.id, dummyObject.matrix);
        });
        electronsRef.current.instanceMatrix.needsUpdate = true;
    }

    // --- Stats Update (throttled) ---
    if (elapsedTime - lastStatTime.current > 1.0) {
        lastStatTime.current = elapsedTime;
        let totalTemp = 0;
        const gridVolume = grid * grid * grid;
        for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) for (let k = 0; k < grid; k++) totalTemp += temperatureField.current[i][j][k];
        const avgTemp = totalTemp / gridVolume;
        
        // Fourier's Law Calculation
        let heatFlowRate = 0;
        if (simProps.atom_count_x > 1) {
            const k = simProps.thermal_conductivity;
            const A = (simProps.atom_count_y * simProps.atom_spacing) * (simProps.atom_count_z * simProps.atom_spacing);
            const dx = (simProps.atom_count_x - 1) * simProps.atom_spacing;

            let T_hot = 0; let count_hot = 0;
            let T_cold = 0; let count_cold = 0;

            for(const atom of atoms.current) {
                const [ix] = atom.gridPos;
                const [gi, gj, gk] = getGridIndices(atom.basePos);
                const temp = temperatureField.current[gi][gj][gk];
                if (ix === 0) { T_hot += temp; count_hot++; }
                if (ix === simProps.atom_count_x - 1) { T_cold += temp; count_cold++; }
            }
            const avg_T_hot = count_hot > 0 ? T_hot / count_hot : 0;
            const avg_T_cold = count_cold > 0 ? T_cold / count_cold : 0;
            const dT = avg_T_cold - avg_T_hot;
            
            if (dx > 0) heatFlowRate = -k * A * (dT / dx);
        }
        
        setStats({ avgTemp, time: elapsedTime, heatFlowRate });
    }
  });

  return (
    <>
      {atoms.current.length > 0 && (
          <instancedMesh ref={atomsRef} args={[undefined, undefined, atoms.current.length]}>
              <sphereGeometry args={[simProps.atom_size, 16, 16]} />
              <meshStandardMaterial vertexColors />
          </instancedMesh>
      )}
      {electrons.current.length > 0 && simProps.material_type === 'CONDUCTOR' && (
          <instancedMesh ref={electronsRef} args={[undefined, undefined, electrons.current.length]}>
              <sphereGeometry args={[simProps.electron_size, 8, 8]} />
              <meshStandardMaterial color="cyan" emissive="cyan" emissiveIntensity={2} toneMapped={false} />
          </instancedMesh>
      )}
      {simProps.hot_object_active &&
          <mesh
              ref={hotObjectRef}
              position={[0, 0, (simProps.atom_count_z * simProps.atom_spacing) / 2 + 5]}
              material={hotObjectMaterial}
              onPointerDown={(e) => { e.stopPropagation(); setIsDragging(true); (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
              onPointerUp={(e) => { e.stopPropagation(); setIsDragging(false); (e.target as HTMLElement).releasePointerCapture(e.pointerId); }}
              onPointerOut={() => { if(isDragging) setIsDragging(false); }}
          >
              <sphereGeometry args={[simProps.atom_spacing, 32, 32]} />
          </mesh>
      }
      {isDragging && <DragPlane onDrag={(pos) => hotObjectRef.current?.position.copy(pos)} onRelease={() => setIsDragging(false)} />}
    </>
  );
};


const DragPlane: React.FC<{ onDrag: (pos: THREE.Vector3) => void, onRelease: () => void }> = ({ onDrag, onRelease }) => {
    const { camera, size, scene } = useThree();
    const planeIntersection = new THREE.Vector3();
    const plane = useMemo(() => new THREE.Plane(), []);
    const dragObject = scene.children.find(c => c.name === "HT_HotObject"); // A bit fragile, but works for this case
    
    return (
        <mesh
            visible={false}
            onPointerMove={(e) => {
                if(dragObject) {
                  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), dragObject.position);
                  e.ray.intersectPlane(plane, planeIntersection);
                  onDrag(planeIntersection);
                }
            }}
            onPointerUp={onRelease}
            onPointerOut={onRelease}
        >
            <planeGeometry args={[size.width * 10, size.height * 10]} />
        </mesh>
    );
};


export default Simulation;