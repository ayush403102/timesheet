import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Clock, Users, CheckCircle, TrendingUp, Calendar, MapPin } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentEntries, setRecentEntries] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, timesheetsResponse] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/timesheet/my`)
      ]);

      setStats(statsResponse.data.stats);
      setRecentEntries(timesheetsResponse.data.slice(0, 5)); // Get last 5 entries
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, description, color = 'emerald' }) => (
    <Card className="card-hover">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">{title}</CardTitle>
        <Icon className={`h-4 w-4 text-${color}-600`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <p className="text-xs text-gray-500 mt-1">{description}</p>
      </CardContent>
    </Card>
  );

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const renderEmployeeStats = () => (
    <>
      <StatCard
        title="Total Hours"
        value={stats?.total_hours || 0}
        icon={Clock}
        description="This month"
        color="emerald"
      />
      <StatCard
        title="Timesheet Entries"
        value={stats?.total_entries || 0}
        icon={Calendar}
        description="Total logged"
        color="blue"
      />
      <StatCard
        title="Pending Approvals"
        value={stats?.pending_approvals || 0}
        icon={CheckCircle}
        description="Awaiting review"
        color="amber"
      />
      <StatCard
        title="Daily Average"
        value={`${stats?.average_daily_hours || 0}h`}
        icon={TrendingUp}
        description="Hours per day"
        color="purple"
      />
    </>
  );

  const renderManagerStats = () => (
    <>
      <StatCard
        title="Team Size"
        value={stats?.team_size || 0}
        icon={Users}
        description="Active members"
        color="emerald"
      />
      <StatCard
        title="Team Hours"
        value={stats?.total_team_hours || 0}
        icon={Clock}
        description="This month"
        color="blue"
      />
      <StatCard
        title="Pending Reviews"
        value={stats?.pending_approvals || 0}
        icon={CheckCircle}
        description="Need approval"
        color="amber"
      />
      <StatCard
        title="Active Projects"
        value={stats?.active_projects || 0}
        icon={TrendingUp}
        description="In progress"
        color="purple"
      />
    </>
  );

  const renderAdminStats = () => (
    <>
      <StatCard
        title="Total Users"
        value={stats?.total_users || 0}
        icon={Users}
        description="Active employees"
        color="emerald"
      />
      <StatCard
        title="Total Hours"
        value={stats?.total_hours || 0}
        icon={Clock}
        description="All teams"
        color="blue"
      />
      <StatCard
        title="Total Entries"
        value={stats?.total_entries || 0}
        icon={Calendar}
        description="System wide"
        color="amber"
      />
      <StatCard
        title="Locations"
        value={Object.keys(stats?.locations || {}).length}
        icon={MapPin}
        description="Office locations"
        color="purple"
      />
    </>
  );

  return (
    <div className="space-y-6 animate-fade-in" data-testid="dashboard">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-emerald-500 to-blue-600 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome to your Dashboard, {user.name}!
        </h1>
        <p className="text-emerald-100">
          Track your time, manage your team, and stay productive across all locations.
        </p>
        <div className="flex items-center space-x-6 mt-4 text-sm">
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4" />
            <span>{user.location}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4" />
            <span>Shift: {user.shift}</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {user.role === 'employee' && renderEmployeeStats()}
        {user.role === 'manager' && renderManagerStats()}
        {user.role === 'admin' && renderAdminStats()}
      </div>

      {/* Location Distribution (Admin Only) */}
      {user.role === 'admin' && stats?.locations && (
        <Card className="card-hover">
          <CardHeader>
            <CardTitle>Team Distribution by Location</CardTitle>
            <CardDescription>Active employees across all office locations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(stats.locations).map(([location, count]) => (
                <div key={location} className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{count}</div>
                  <div className="text-sm text-gray-600">{location}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle>Recent Timesheet Entries</CardTitle>
          <CardDescription>
            {user.role === 'employee' ? 'Your latest time entries' : 'Latest team activity'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentEntries.length > 0 ? (
            <div className="space-y-3">
              {recentEntries.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <div className="text-sm font-medium text-gray-900">
                        {formatDate(entry.date)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {entry.start_time} - {entry.end_time}
                      </div>
                      <div className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded">
                        {entry.hours_worked}h
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 mt-1 truncate">
                      {entry.work_description}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      entry.is_approved 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {entry.is_approved ? 'Approved' : 'Pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No timesheet entries yet</p>
              <p className="text-sm">Start by logging your first entry!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Frequently used features for your role</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="p-4 text-left bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors">
              <Clock className="h-6 w-6 text-emerald-600 mb-2" />
              <div className="font-medium text-gray-900">Log Time Entry</div>
              <div className="text-sm text-gray-600">Record today's work hours</div>
            </button>
            
            {user.role !== 'employee' && (
              <button className="p-4 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                <Users className="h-6 w-6 text-blue-600 mb-2" />
                <div className="font-medium text-gray-900">Team Overview</div>
                <div className="text-sm text-gray-600">View team timesheets</div>
              </button>
            )}
            
            <button className="p-4 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
              <TrendingUp className="h-6 w-6 text-purple-600 mb-2" />
              <div className="font-medium text-gray-900">Reports</div>
              <div className="text-sm text-gray-600">Generate time reports</div>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;