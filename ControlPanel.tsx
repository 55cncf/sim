import React from 'react';
import type { SimulationProperties, Stats } from '../types';

interface ControlPanelProps {
  simProps: SimulationProperties;
  setSimProps: React.Dispatch<React.SetStateAction<SimulationProperties>>;
  status: 'stopped' | 'running' | 'paused';
  stats: Stats;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onBuild: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  simProps,
  setSimProps,
  status,
  stats,
  onStart,
  onPause,
  onReset,
  onBuild,
}) => {
  const handlePropChange = <K extends keyof SimulationProperties,>(
    key: K,
    value: SimulationProperties[K]
  ) => {
    setSimProps(prev => ({ ...prev, [key]: value }));
  };

  const statusText = status === 'running' ? 'Running' : status === 'paused' ? 'Paused' : 'Stopped';

  return (
    <div className="space-y-4 text-sm">
      <h1 className="text-xl font-bold text-cyan-400">Heat Transfer Simulation</h1>
      
      <div className="grid grid-cols-3 gap-2">
        <button onClick={onStart} className="px-4 py-2 bg-green-600 rounded hover:bg-green-500 transition-colors">Start</button>
        <button onClick={onPause} className="px-4 py-2 bg-yellow-600 rounded hover:bg-yellow-500 transition-colors">{status === 'paused' ? 'Resume' : 'Pause'}</button>
        <button onClick={onReset} className="px-4 py-2 bg-red-600 rounded hover:bg-red-500 transition-colors">Reset</button>
      </div>

      <div className="p-3 bg-gray-700 rounded-md">
        <div className="flex justify-between"><span className="font-semibold">Status:</span> <span>{statusText}</span></div>
        <div className="flex justify-between"><span className="font-semibold">Avg Temp:</span> <span>{stats.avgTemp.toFixed(1)}°C</span></div>
        <div className="flex justify-between"><span className="font-semibold">Time:</span> <span>{stats.time.toFixed(1)}s</span></div>
        <div className="flex justify-between"><span className="font-semibold">Heat Flow Rate:</span> <span>{stats.heatFlowRate.toFixed(2)}</span></div>
        <Slider id="simulation_speed" label="Simulation Speed" value={simProps.simulation_speed} min={0.1} max={5} step={0.1} onChange={v => handlePropChange('simulation_speed', v)} />
      </div>

      <div>
        <label className="block mb-2 font-semibold">Material Type</label>
        <div className="flex space-x-2">
            <button onClick={() => handlePropChange('material_type', 'CONDUCTOR')} className={`flex-1 py-2 rounded ${simProps.material_type === 'CONDUCTOR' ? 'bg-cyan-600' : 'bg-gray-600'}`}>Conductor</button>
            <button onClick={() => handlePropChange('material_type', 'INSULATOR')} className={`flex-1 py-2 rounded ${simProps.material_type === 'INSULATOR' ? 'bg-cyan-600' : 'bg-gray-600'}`}>Insulator</button>
        </div>
      </div>

      <Section title="Material Properties">
        <Slider id="thermal_conductivity" label="Thermal Conductivity" value={simProps.thermal_conductivity} min={0.1} max={10} step={0.1} onChange={v => handlePropChange('thermal_conductivity', v)} />
        <Slider id="vibration_scale" label="Vibration Scale" value={simProps.vibration_scale} min={0.1} max={10} step={0.1} onChange={v => handlePropChange('vibration_scale', v)} />
      </Section>
      
      <Section title="Lattice Settings">
        <button onClick={onBuild} className="w-full px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 transition-colors mb-2">Build/Update Lattice</button>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Slider id="atom_count_x" label="Atoms X" value={simProps.atom_count_x} min={2} max={20} step={1} onChange={v => handlePropChange('atom_count_x', v)} />
            <Slider id="atom_count_y" label="Atoms Y" value={simProps.atom_count_y} min={2} max={20} step={1} onChange={v => handlePropChange('atom_count_y', v)} />
            <Slider id="atom_count_z" label="Atoms Z" value={simProps.atom_count_z} min={2} max={20} step={1} onChange={v => handlePropChange('atom_count_z', v)} />
            <Slider id="atom_spacing" label="Atom Spacing" value={simProps.atom_spacing} min={0.5} max={5} step={0.1} onChange={v => handlePropChange('atom_spacing', v)} />
            <Slider id="atom_size" label="Atom Size" value={simProps.atom_size} min={0.1} max={2} step={0.05} onChange={v => handlePropChange('atom_size', v)} />
        </div>
      </Section>

      {simProps.material_type === 'CONDUCTOR' && (
        <Section title="Electron Settings">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Slider id="electron_count" label="Electron Count" value={simProps.electron_count} min={10} max={500} step={10} onChange={v => handlePropChange('electron_count', v)} />
            <Slider id="electron_size" label="Electron Size" value={simProps.electron_size} min={0.01} max={0.5} step={0.01} onChange={v => handlePropChange('electron_size', v)} />
            <Slider id="electron_speed" label="Electron Speed" value={simProps.electron_speed} min={0.1} max={5} step={0.1} onChange={v => handlePropChange('electron_speed', v)} />
            <Slider id="electron_drift_strength" label="Electron Drift" value={simProps.electron_drift_strength} min={0.0} max={5} step={0.1} onChange={v => handlePropChange('electron_drift_strength', v)} />
          </div>
        </Section>
      )}

      <Section title="Heat Sources">
        <Slider id="hot_temperature" label="Hot Temperature" value={simProps.hot_temperature} min={0} max={1000} step={10} onChange={v => handlePropChange('hot_temperature', v)} />
        <Slider id="cold_temperature" label="Cold Temperature" value={simProps.cold_temperature} min={0} max={1000} step={10} onChange={v => handlePropChange('cold_temperature', v)} />
        <Slider id="ambient_temperature" label="Ambient Temperature" value={simProps.ambient_temperature} min={0} max={1000} step={10} onChange={v => handlePropChange('ambient_temperature', v)} />
      </Section>

      <Section title="Movable Hot Object">
        <div className="flex items-center justify-between">
            <label htmlFor="hot_object_active" className="font-semibold">Active</label>
            <input
                type="checkbox"
                id="hot_object_active"
                checked={simProps.hot_object_active}
                onChange={e => handlePropChange('hot_object_active', e.target.checked)}
                className="form-checkbox h-5 w-5 text-cyan-600 bg-gray-700 border-gray-500 rounded focus:ring-cyan-500"
            />
        </div>
        <div className={`mt-2 space-y-2 ${!simProps.hot_object_active ? 'opacity-50' : ''}`}>
          <Slider id="hot_object_temperature" label="Temperature" value={simProps.hot_object_temperature} min={0} max={2000} step={50} onChange={v => handlePropChange('hot_object_temperature', v)} disabled={!simProps.hot_object_active} />
          <Slider id="hot_object_radius_cells" label="Radius (cells)" value={simProps.hot_object_radius_cells} min={1} max={10} step={1} onChange={v => handlePropChange('hot_object_radius_cells', v)} disabled={!simProps.hot_object_active} />
        </div>
      </Section>
    </div>
  );
};

const Section: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
  <div className="p-3 bg-gray-700/50 rounded-md">
    <h2 className="text-md font-semibold mb-2 text-cyan-500">{title}</h2>
    {children}
  </div>
);

interface SliderProps {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}

const Slider: React.FC<SliderProps> = ({ id, label, value, min, max, step, onChange, disabled=false }) => (
    <div>
        <div className="flex justify-between items-baseline">
            <label htmlFor={id} className="block text-gray-300">{label}</label>
            <span className="text-cyan-400 font-mono">{value.toFixed(step < 1 ? 2 : 0)}</span>
        </div>
        <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={e => onChange(parseFloat(e.target.value))}
            disabled={disabled}
            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
    </div>
);


export default ControlPanel;