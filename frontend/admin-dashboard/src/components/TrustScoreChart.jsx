import React from 'react';

const TrustScoreChart = ({ students }) => {
  const getDistribution = () => {
    const safe = students.filter(s => s.trust_score >= 90).length;
    const suspicious = students.filter(s => s.trust_score >= 70 && s.trust_score < 90).length;
    const highRisk = students.filter(s => s.trust_score < 70).length;
    const total = students.length || 1;

    return {
      safe: { count: safe, percentage: (safe / total * 100).toFixed(1) },
      suspicious: { count: suspicious, percentage: (suspicious / total * 100).toFixed(1) },
      highRisk: { count: highRisk, percentage: (highRisk / total * 100).toFixed(1) }
    };
  };

  const dist = getDistribution();

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-bold mb-4">Trust Score Distribution</h2>
      
      <div className="space-y-4">
        {/* Safe */}
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-green-400 font-semibold">Safe (90-100)</span>
            <span className="text-gray-400">{dist.safe.count} students ({dist.safe.percentage}%)</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-4">
            <div
              className="bg-green-500 h-4 rounded-full transition-all"
              style={{ width: `${dist.safe.percentage}%` }}
            ></div>
          </div>
        </div>

        {/* Suspicious */}
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-yellow-400 font-semibold">Suspicious (70-89)</span>
            <span className="text-gray-400">{dist.suspicious.count} students ({dist.suspicious.percentage}%)</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-4">
            <div
              className="bg-yellow-500 h-4 rounded-full transition-all"
              style={{ width: `${dist.suspicious.percentage}%` }}
            ></div>
          </div>
        </div>

        {/* High Risk */}
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-red-400 font-semibold">High Risk (&lt;70)</span>
            <span className="text-gray-400">{dist.highRisk.count} students ({dist.highRisk.percentage}%)</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-4">
            <div
              className="bg-red-500 h-4 rounded-full transition-all"
              style={{ width: `${dist.highRisk.percentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 pt-6 border-t border-gray-700">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-green-400">{dist.safe.count}</div>
            <div className="text-xs text-gray-400">Safe</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-yellow-400">{dist.suspicious.count}</div>
            <div className="text-xs text-gray-400">Suspicious</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-400">{dist.highRisk.count}</div>
            <div className="text-xs text-gray-400">High Risk</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrustScoreChart;
