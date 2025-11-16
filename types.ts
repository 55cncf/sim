import type { Vector3 } from 'three';

export interface SimulationProperties {
  material_type: 'CONDUCTOR' | 'INSULATOR';
  thermal_conductivity: number;
  atom_count_x: number;
  atom_count_y: number;
  atom_count_z: number;
  atom_spacing: number;
  atom_size: number;
  electron_count: number;
  electron_size: number;
  electron_speed: number;
  electron_drift_strength: number;
  hot_temperature: number;
  cold_temperature: number;
  ambient_temperature: number;
  hot_region_radius: number;
  cold_region_radius: number;
  grid_size: number;
  vibration_scale: number;
  simulation_speed: number;
  hot_object_active: boolean;
  hot_object_temperature: number;
  hot_object_radius_cells: number;
  hot_region_x: number;
  hot_region_y: number;
  hot_region_z: number;
  cold_region_x: number;
  cold_region_y: number;
  cold_region_z: number;
}

export interface AtomState {
  id: number;
  basePos: Vector3;
  position: Vector3;
  vibrationAmplitude: number;
  vibrationPhase: number;
  vibrationDecay: number;
  gridPos: [number, number, number];
  temperature: number;
}

export interface ElectronState {
  id: number;
  position: Vector3;
  velocity: Vector3;
  temperature: number;
  baseSpeed: number;
}

export interface Bounds {
    min: Vector3;
    max: Vector3;
}

export interface Stats {
  avgTemp: number;
  time: number;
  heatFlowRate: number;
}
