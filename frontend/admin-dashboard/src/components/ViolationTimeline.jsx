import React from 'react';

const ViolationTimeline = ({ violations }) => {
  const getViolationStats = () => {
    const stats = {};
    violations.forEach(v => {
      stats[v.type] = (stats[v.type] || 0) + 1;
    });
    return Object.entries(stats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  };

  const stats = getViolationStats();
  const maxCount = stats.length > 0 ? stats[0][1] : 1;

  const getSeverityColor = (type) => {
    const criticalTypes = ['devtools_opened', 'multiple_faces', 'phone_detected', 'location_changed'];
    const highTypes = ['copy_attempt', 'paste_attempt', 'fullscreen_exit', 'face_not_detected'];
    const mediumTypes = ['tab_switch', 'looking_away', 'print_screen_attempt'];
    
    if (criticalTypes.includes(type)) return 'bg-red-500';
    if (highTypes.includes(type)) return 'bg-orange-500';
    if (mediumTypes.includes(type)) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-bold mb-4">Violation Statistics</h2>
      
      {stats.length === 0 ? (
        <p className="text-gray-400">No violations recorded</p>
      ) : (
        <div className="space-y-3">
          {stats.map(([type, count]) => (
            <div key={type}>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-300">
                  {type.replace(/_/g, ' ').toUpperCase()}
                </span>
                <span className="text-sm font-bold text-gray-400">{count}</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3">
                <div
                  className={`h-3 rounded-full transition-all ${getSeverityColor(type)}`}
                  style={{ width: `${(count / maxCount) * 100}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Activity */}
      <div className="mt-6 pt-6 border-t border-gray-700">
        <h3 className="font-semibold mb-3 text-sm text-gray-400">Recent Activity</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {violations.slice(0, 10).map((v, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <div className={`w-2 h-2 rounded-full ${getSeverityColor(v.type)}`}></div>
              <span className="text-gray-400">
                {new Date(v.timestamp).toLocaleTimeString()}
              </span>
              <span className="text-gray-300 flex-1">
                {v.type.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ViolationTimeline;
