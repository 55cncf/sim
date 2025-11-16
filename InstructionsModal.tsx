import React from 'react';

interface InstructionsModalProps {
  onClose: () => void;
}

const InstructionsModal: React.FC<InstructionsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-800 text-gray-200 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl" aria-label="Close instructions">&times;</button>
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">Simulation Guide</h2>
        
        <h3 className="text-xl font-semibold text-cyan-500 mt-6 mb-2">How to Use</h3>
        <ul className="list-disc list-inside space-y-2">
          <li><strong>Start/Pause/Reset:</strong> Use the main control buttons to manage the simulation.</li>
          <li><strong>Build/Update Lattice:</strong> Change lattice settings and click this button to apply them. This resets the simulation.</li>
          <li><strong>Material Type:</strong> Switch between 'Conductor' and 'Insulator' to see different heat transfer mechanisms.</li>
          <li><strong>Movable Hot Object:</strong> Activate the hot object, then click and drag it within the simulation view to apply localized heat.</li>
          <li><strong>Camera Controls:</strong> Click and drag to rotate the view. Use the mouse wheel to zoom in and out. Right-click and drag to pan.</li>
          <li><strong>Parameters:</strong> Adjust the sliders to see how different physical properties affect heat transfer in real-time.</li>
        </ul>
        
        <h3 className="text-xl font-semibold text-cyan-500 mt-6 mb-2">Theoretical Concepts</h3>
        <div className="space-y-4">
          <p>This simulation visualizes heat transfer by conduction, which occurs through two primary mechanisms:</p>
          <div>
            <h4 className="font-bold">1. Conductors (e.g., Metals)</h4>
            <p>In conductors, heat is primarily transferred by the movement of free electrons. These electrons are not bound to any single atom and can move freely throughout the material. When one end is heated, electrons in that region gain kinetic energy and move faster. They travel, collide with cooler atoms and other electrons, and transfer their energy, effectively spreading heat quickly.
            <br/>- <strong>Higher Conductivity:</strong> Corresponds to more free electrons, leading to faster heat transfer.
            <br/>- <strong>Higher Temperature:</strong> Increases random vibrations of atoms (phonons), which can scatter electrons and slightly impede their movement, a phenomenon known as thermal resistance.</p>
          </div>
          <div>
            <h4 className="font-bold">2. Insulators (e.g., Wood, Glass)</h4>
            <p>In insulators, electrons are tightly bound to their atoms and cannot move freely. Heat is transferred through lattice vibrations, also known as <strong>phonons</strong>. When part of the material is heated, its atoms vibrate more vigorously. These vibrations are passed along to neighboring atoms in a chain reaction, like a wave. This process is generally much slower than electron-based conduction.
            <br/>- <strong>Higher Temperature:</strong> Can increase phonon-phonon scattering, which can sometimes hinder efficient, directional heat flow.</p>
          </div>
          <div>
            <h4 className="font-bold">Fourier's Law of Heat Conduction</h4>
            <p>The rate of heat flow (Q/t) through a material is quantified by Fourier's Law: <code>Q/t = -k * A * (dT/dx)</code>, where:
            <br/>- <strong>k</strong> is the thermal conductivity of the material.
            <br/>- <strong>A</strong> is the cross-sectional area through which heat is flowing.
            <br/>- <strong>dT/dx</strong> is the temperature gradient (the change in temperature over distance).
            <br/>The simulation calculates and displays this value, showing how quickly thermal energy is moving from the hot side to the cold side.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstructionsModal;
