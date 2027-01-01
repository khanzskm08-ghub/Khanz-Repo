import React, { useState } from 'react';

interface DisclaimerModalProps {
  isOpen: boolean;
  disclaimerText: string;
  onAgree: (dontShowAgain: boolean) => void;
}

const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ isOpen, disclaimerText, onAgree }) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const handleAgreeClick = () => {
    onAgree(dontShowAgain);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-[#1C2128] rounded-lg border border-gray-700/50 shadow-lg w-full max-w-lg m-4 overflow-hidden transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-100 mb-4">Disclaimer & Terms of Use</h2>
          <div className="max-h-60 overflow-y-auto pr-4 text-gray-400 text-sm space-y-3">
            {disclaimerText.split('\n').map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        </div>
        <div className="bg-gray-900/30 px-6 py-4">
           <div className="flex items-center mb-4">
            <input
              id="dont-show-again"
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-600 ring-offset-gray-800 focus:ring-2"
            />
            <label htmlFor="dont-show-again" className="ml-2 text-sm font-medium text-gray-300">
              Do not show this again
            </label>
          </div>
          <button
            onClick={handleAgreeClick}
            className="w-full text-white bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-500/50 font-medium rounded-lg text-lg px-5 py-3.5 text-center transition-all duration-300 ease-in-out"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
      <style>{`
        @keyframes fade-in-scale {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fade-in-scale {
          animation: fade-in-scale 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default DisclaimerModal;
