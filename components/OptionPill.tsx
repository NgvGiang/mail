import React from 'react';

interface OptionPillProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

export const OptionPill: React.FC<OptionPillProps> = ({ label, selected, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border
        ${selected 
          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/50' 
          : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
        }
      `}
    >
      {label}
    </button>
  );
};