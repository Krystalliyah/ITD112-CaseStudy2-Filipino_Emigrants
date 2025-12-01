import React, { useState, useEffect } from 'react';
import { User, Mail, Upload, Trash2, Edit2, Save, X, Loader2 } from 'lucide-react';
import { getUserActivities } from '../services/activityService';

const Profile = ({ user }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    picture: null
  });

  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [tempProfile, setTempProfile] = useState({ ...profile });

  // Load user data from Firebase when component mounts
  useEffect(() => {
    if (user) {
      const userData = {
        name: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email || '',
        picture: user.photoURL || null
      };
      setProfile(userData);
      setTempProfile(userData);
      
      // Load real activities
      loadActivities();
    }
  }, [user]);

  const loadActivities = async () => {
    if (!user) return;
    
    setLoadingActivities(true);
    try {
      console.log('🔍 Loading activities for user:', user.uid);
      const userActivities = await getUserActivities(user.uid, 10);
      console.log('📊 Activities fetched:', userActivities);
      setActivities(userActivities);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoadingActivities(false);
    }
  };

  const handleEdit = () => {
    setTempProfile({ ...profile });
    setIsEditing(true);
  };

  const handleSave = () => {
    setProfile({ ...tempProfile });
    setIsEditing(false);
    // TODO: Save to Firestore if needed
    console.log('Profile updated:', tempProfile);
  };

  const handleCancel = () => {
    setTempProfile({ ...profile });
    setIsEditing(false);
  };

  const handleChange = (field, value) => {
    setTempProfile({ ...tempProfile, [field]: value });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-amber-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-6">
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-white text-3xl font-bold shadow-md">
                {profile.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              
              <div>
                {isEditing ? (
                  <input
                    type="text"
                    value={tempProfile.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="text-2xl font-bold text-gray-800 mb-2 px-3 py-1 border-2 border-yellow-400 rounded-lg focus:outline-none focus:border-yellow-500"
                  />
                ) : (
                  <h1 className="text-2xl font-bold text-gray-800">{profile.name}</h1>
                )}
                
                {isEditing ? (
                  <input
                    type="email"
                    value={tempProfile.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="text-gray-600 px-3 py-1 border-2 border-yellow-400 rounded-lg focus:outline-none focus:border-yellow-500 mt-2"
                    disabled
                    title="Email cannot be changed"
                  />
                ) : (
                  <div className="flex items-center gap-2 text-gray-600 mt-1">
                    <Mail className="w-4 h-4" />
                    {profile.email}
                  </div>
                )}
                
                {/* User ID (hidden, for debugging) */}
                {user && (
                  <p className="text-xs text-gray-400 mt-1">
                    ID: {user.uid.slice(0, 8)}...
                  </p>
                )}
              </div>
            </div>

            {/* Edit Button */}
            {!isEditing ? (
              <button
                onClick={handleEdit}
                className="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-gray-800 rounded-lg hover:bg-yellow-500 transition-colors font-medium"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-gray-800 rounded-lg hover:bg-yellow-500 transition-colors font-medium"
                >
                  <Save className="w-4 h-4" />
                  Save
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Activity Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <User className="w-5 h-5 text-yellow-600" />
            Recent Activity
          </h2>

          <div className="space-y-3">
            {loadingActivities ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-yellow-600 animate-spin" />
                <span className="ml-3 text-gray-600">Loading activities...</span>
              </div>
            ) : activities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No recent activity</p>
                <p className="text-xs mt-1">Upload or delete files to see activity here</p>
              </div>
            ) : (
              activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-center gap-4 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    activity.type === 'uploaded' 
                      ? 'bg-yellow-100' 
                      : 'bg-red-100'
                  }`}>
                    {activity.type === 'uploaded' ? (
                      <Upload className={`w-5 h-5 text-yellow-600`} />
                    ) : (
                      <Trash2 className={`w-5 h-5 text-red-600`} />
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">
                      {activity.type === 'uploaded' ? 'Uploaded' : 'Deleted'}: {activity.fileName || activity.datasetType}
                    </p>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>{new Date(activity.timestamp?.toDate?.() || activity.timestamp).toLocaleDateString()}</span>
                      {activity.recordsCount && (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">
                          {activity.recordsCount.toLocaleString()} records
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;