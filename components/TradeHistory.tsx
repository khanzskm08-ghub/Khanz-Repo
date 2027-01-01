
import React from 'react';
import { TradeHistoryItem } from '../types';
import { ClockIcon, TrashIcon } from './Icons';

interface TradeHistoryProps {
  history: TradeHistoryItem[];
  onClearHistory: () => void;
}

const biasColorClasses = {
  Bullish: "text-blue-400 border-blue-400/50",
  Bearish: "text-red-400 border-red-400/50",
  Neutral: "text-yellow-400 border-yellow-400/50",
};

const formatDate = (isoString: string) => {
  return new Date(isoString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const TradeHistory: React.FC<TradeHistoryProps> = ({ history, onClearHistory }) => {
  if (history.length === 0) {
    return (
      <div className="mt-8 bg-gray-800/50 p-6 rounded-lg border border-gray-700/50 border-dashed backdrop-blur-sm">
        <h2 className="text-2xl font-bold mb-4 text-gray-100 flex items-center">
            <ClockIcon className="w-6 h-6 mr-3 text-gray-400" />
            Trade History
        </h2>
        <p className="text-center text-gray-500 text-lg py-8">No trade history yet. Generate an analysis to start.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 bg-gray-800/50 p-6 rounded-lg border border-gray-700/50 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-100 flex items-center">
          <ClockIcon className="w-6 h-6 mr-3 text-gray-400" />
          Trade History
        </h2>
        <button
          onClick={() => {
            if (window.confirm("Are you sure you want to clear all trade history? This action cannot be undone.")) {
              onClearHistory();
            }
          }}
          className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-red-400 bg-red-900/30 border border-red-400/30 rounded-lg hover:bg-red-900/50 transition-colors"
          aria-label="Clear trade history"
        >
          <TrashIcon className="w-4 h-4" />
          <span>Clear History</span>
        </button>
      </div>
      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
        {history.map((trade) => (
          <div key={trade.id} className={`p-4 rounded-lg border bg-gray-900/30 ${biasColorClasses[trade.marketBias]}`}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className={`font-bold text-lg ${biasColorClasses[trade.marketBias].split(' ')[0]}`}>{trade.marketBias} Trade</p>
                <p className="text-xs text-gray-400">{formatDate(trade.timestamp)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Confidence</p>
                <p className="font-semibold text-gray-200">{trade.confidence}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-gray-800/50 p-2 rounded">
                <p className="font-semibold text-gray-400 text-xs">Entry Zone</p>
                <p className="text-gray-200">{trade.entryZone}</p>
              </div>
              <div className="bg-gray-800/50 p-2 rounded">
                <p className="font-semibold text-gray-400 text-xs">Stop Loss</p>
                <p className="text-gray-200">{trade.stopLoss}</p>
              </div>
              <div className="bg-gray-800/50 p-2 rounded">
                <p className="font-semibold text-gray-400 text-xs">Target 1</p>
                <p className="text-gray-200">{trade.target1}</p>
              </div>
              <div className="bg-gray-800/50 p-2 rounded">
                <p className="font-semibold text-gray-400 text-xs">Target 2</p>
                <p className="text-gray-200">{trade.target2}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TradeHistory;
