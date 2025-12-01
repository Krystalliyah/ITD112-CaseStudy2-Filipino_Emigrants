import React from 'react';
import { Database, Tags, Calendar, Award } from 'lucide-react';

function StatsCards({ stats, filteredTotal, dominantCategory }) {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
        <div className="flex items-center gap-3 mb-2">
          <Database size={20} className="text-blue-600" />
          <h4 className="text-sm font-medium text-blue-800">Total Emigrants</h4>
        </div>
        <p className="text-3xl font-bold text-blue-900">
          {(filteredTotal || stats.totalRecords).toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">
          {filteredTotal ? 'Filtered results' : 'Across all years and categories'}
        </p>
      </div>

      <div className="bg-green-50 rounded-lg p-6 border border-green-200">
        <div className="flex items-center gap-3 mb-2">
          <Tags size={20} className="text-green-600" />
          <h4 className="text-sm font-medium text-green-800">Categories</h4>
        </div>
        <p className="text-3xl font-bold text-green-900">
          {stats.categories}
        </p>
        <p className="text-xs text-gray-500">Categories in dataset</p>
      </div>

      <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
        <div className="flex items-center gap-3 mb-2">
          <Calendar size={20} className="text-purple-600" />
          <h4 className="text-sm font-medium text-purple-800">Date Range</h4>
        </div>
        <p className="text-2xl font-bold text-purple-900">
          {stats.yearRange || '-'}
        </p>
        <p className="text-xs text-gray-500">Data collection period</p>
      </div>

      {dominantCategory && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-6 border border-amber-200">
          <div className="flex items-center gap-3 mb-2">
            <Award size={20} className="text-amber-600" />
            <h4 className="text-sm font-medium text-amber-800">Dominant Category</h4>
          </div>
          <p className="text-2xl font-bold text-amber-900 truncate">
            {dominantCategory.name}
          </p>
          <p className="text-xs text-gray-500">
            {dominantCategory.percentage}% ({dominantCategory.count.toLocaleString()})
          </p>
        </div>
      )}
    </div>
  );
}

export default StatsCards;