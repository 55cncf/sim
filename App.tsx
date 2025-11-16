import React, { useState, useCallback } from 'react';
import { SimulationProperties, Stats } from './types';
import ControlPanel from './components/ControlPanel';
import Simulation from './components/Simulation';
import InstructionsModal from './components/InstructionsModal';

const DEFAULT_PROPS: SimulationProperties = {
  material_type: 'CONDUCTOR',
  thermal_conductivity: 1.0,
  atom_count_x: 8,
  atom_count_y: 8,
  atom_count_z: 3,
  atom_spacing: 1.5,
  atom_size: 0.4,
  electron_count: 100,
  electron_size: 0.08,
  electron_speed: 0.8,
  electron_drift_strength: 2.0,
  hot_temperature: 120,
  cold_temperature: 20,
  ambient_temperature: 25,
  hot_region_radius: 2,
  cold_region_radius: 2,
  grid_size: 25,
  vibration_scale: 1.5,
  simulation_speed: 1.0,
  hot_object_active: false,
  hot_object_temperature: 300,
  hot_object_radius_cells: 3,
  hot_region_x: 0.1,
  hot_region_y: 0.5,
  hot_region_z: 0.5,
  cold_region_x: 0.9,
  cold_region_y: 0.5,
  cold_region_z: 0.5,
};

export default function App() {
  const [simProps, setSimProps] = useState<SimulationProperties>(DEFAULT_PROPS);
  const [status, setStatus] = useState<'stopped' | 'running' | 'paused'>('stopped');
  const [stats, setStats] = useState<Stats>({ avgTemp: 0, time: 0, heatFlowRate: 0 });
  const [buildTrigger, setBuildTrigger] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);

  const handleStart = useCallback(() => {
    if (status === 'stopped') {
      setBuildTrigger(t => t + 1);
    }
    setStatus('running');
  }, [status]);

  const handlePause = useCallback(() => {
    setStatus(current => (current === 'running' ? 'paused' : 'running'));
  }, []);

  const handleReset = useCallback(() => {
    setStatus('stopped');
    setStats({ avgTemp: 0, time: 0, heatFlowRate: 0 });
  }, []);
  
  const handleBuild = useCallback(() => {
     setBuildTrigger(t => t + 1);
     setStatus('stopped');
  }, []);


  return (
    <>
      <div className="flex flex-col md:flex-row h-screen w-screen bg-gray-900 text-gray-200">
        <div className="w-full md:w-80 lg:w-96 p-4 overflow-y-auto bg-gray-800 shadow-lg flex-shrink-0">
          <ControlPanel
            simProps={simProps}
            setSimProps={setSimProps}
            status={status}
            stats={stats}
            onStart={handleStart}
            onPause={handlePause}
            onReset={handleReset}
            onBuild={handleBuild}
          />
        </div>
        <div className="flex-grow h-full w-full relative">
          <button 
            onClick={() => setShowInstructions(true)}
            className="absolute top-4 right-4 z-10 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-full shadow-lg transition-transform transform hover:scale-105"
            aria-label="Show instructions"
          >
            ?
          </button>
          <Simulation
            simProps={simProps}
            status={status}
            setStats={setStats}
            buildTrigger={buildTrigger}
          />
        </div>
      </div>
      {showInstructions && <InstructionsModal onClose={() => setShowInstructions(false)} />}
    </>
  );
}
