
import React from 'react';
import { PlayIcon, PauseIcon } from './Icons';

interface TTSControlsProps {
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayPause: () => void;
  disabled: boolean;
}

const TTSControls: React.FC<TTSControlsProps> = ({
  selectedLanguage,
  onLanguageChange,
  isPlaying,
  isLoading,
  onPlayPause,
  disabled,
}) => {
  return (
    <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700/50 backdrop-blur-sm flex items-center justify-between space-x-4">
      <div className="flex items-center space-x-3">
        <label htmlFor="tts-language" className="text-sm font-medium text-gray-300">
          Listen in:
        </label>
        <select
          id="tts-language"
          value={selectedLanguage}
          onChange={(e) => onLanguageChange(e.target.value)}
          disabled={disabled || isLoading || isPlaying}
          className="bg-gray-900/70 border border-gray-600 rounded-md py-1.5 px-2 text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all disabled:opacity-60"
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="ne">Nepali</option>
        </select>
      </div>
      <button
        onClick={onPlayPause}
        disabled={disabled || isLoading}
        className="w-12 h-12 flex items-center justify-center text-white bg-blue-600 rounded-full hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-500/50 transition-all duration-300 ease-in-out disabled:bg-gray-600 disabled:cursor-not-allowed"
        aria-label={isPlaying ? 'Pause analysis reading' : 'Play analysis reading'}
      >
        {isLoading ? (
          <svg className="animate-spin h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        ) : isPlaying ? (
          <PauseIcon className="w-6 h-6" />
        ) : (
          <PlayIcon className="w-6 h-6" />
        )}
      </button>
    </div>
  );
};

export default TTSControls;
