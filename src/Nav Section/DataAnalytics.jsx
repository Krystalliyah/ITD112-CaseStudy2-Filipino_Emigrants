import React, { useState } from 'react';
import { BarChart3, Users, MapPin, GraduationCap, Briefcase } from 'lucide-react';
import AgeAnalytics from '../component/AgeAnalytics';
import SexAnalytics from '../component/SexAnalytics';
import OriginAnalytics from '../component/OriginAnalytics';
import CivilStatusAnalytics from '../component/CivilStatusAnalytics';
import OccupationAnalytics from '../component/OccupationAnalytics';
import EducationAnalytics from '../component/EducationAnalytics';
import AllCountriesAnalytics from '../component/AllCountriesAnalytics';
import MajorCountriesAnalytics from '../component/MajorCountriesAnalytics';

function DataAnalytics() {
  const [selectedDataset, setSelectedDataset] = useState(null);

  const datasets = [
    { 
      id: 'emigrants_age', 
      name: 'Age', 
      icon: Users, 
      color: 'blue', 
      collection: 'emigrants_age',
      component: AgeAnalytics,
      description: 'Age distribution analysis'
    },
    { 
      id: 'emigrants_sex', 
      name: 'Sex', 
      icon: Users, 
      color: 'pink', 
      collection: 'emigrants_sex',
      component: SexAnalytics,
      description: 'Gender composition analysis'
    },
    { 
      id: 'emigrants_origin', 
      name: 'Place of Origin', 
      icon: MapPin, 
      color: 'green', 
      collection: 'emigrants_origin',
      component: OriginAnalytics,
      description: 'Geographic distribution'
    },
    { 
      id: 'emigrants_civil_status', 
      name: 'Civil Status', 
      icon: Users, 
      color: 'purple', 
      collection: 'emigrants_civil_status',
      component: CivilStatusAnalytics,
      description: 'Marital status breakdown'
    },
    { 
      id: 'emigrants_occupation', 
      name: 'Occupation', 
      icon: Briefcase, 
      color: 'orange', 
      collection: 'emigrants_occupation',
      component: OccupationAnalytics,
      description: 'Top occupations ranking'
    },
    { 
      id: 'emigrants_education', 
      name: 'Education', 
      icon: GraduationCap, 
      color: 'indigo', 
      collection: 'emigrants_education',
      component: EducationAnalytics,
      description: 'Educational attainment'
    },
    { 
      id: 'emigrants_countries', 
      name: 'All Countries', 
      icon: MapPin, 
      color: 'red', 
      collection: 'emigrants_countries',
      component: AllCountriesAnalytics,
      description: 'Global destination analysis'
    },
    { 
      id: 'emigrants_major_countries', 
      name: 'Major Countries', 
      icon: MapPin, 
      color: 'yellow', 
      collection: 'emigrants_major_countries',
      component: MajorCountriesAnalytics,
      description: 'Top destinations trends'
    }
  ];

  const handleDatasetClick = (dataset) => {
    setSelectedDataset(dataset);
  };

  const SelectedComponent = selectedDataset?.component;

  return (
    <div>
      <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Data Analytics</h2>
      
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <BarChart3 size={24} className="text-yellow-500" />
          <h3 className="text-xl font-semibold text-gray-800">Select Dataset</h3>
        </div>
        <p className="text-gray-600 mb-6">
          Choose a dataset below to visualize and analyze Filipino emigrants data:
        </p>
        

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {datasets.map((dataset) => {
            const Icon = dataset.icon;
            return (
              <button
                key={dataset.id}
                onClick={() => handleDatasetClick(dataset)}
                className={`bg-gray-50 hover:bg-yellow-50 border-2 ${
                  selectedDataset?.id === dataset.id 
                    ? 'border-yellow-400 bg-yellow-50' 
                    : 'border-gray-200 hover:border-yellow-400'
                } rounded-lg p-4 text-left transition-all group`}
              >
                <div className="flex items-center gap-3 mb-2">
                 
                  <Icon size={24} className={`text-${dataset.color}-500`} />
                  <h4 className="font-semibold text-gray-800">{dataset.name}</h4>
                </div>
                <p className="text-sm text-gray-500">
                  {dataset.description}
                </p>
              </button>
            );
          })}
          
          </div>
        
        </div>
          
      </div>

      {SelectedComponent && (
        <SelectedComponent collection={selectedDataset.collection} name={selectedDataset.name} />
      )}

      
    </div>
  );
}

export default DataAnalytics;