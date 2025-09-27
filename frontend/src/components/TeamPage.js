import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Users, Clock, MapPin, Filter, Download } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TeamPage = ({ user }) => {
  const [teamTimesheets, setTeamTimesheets] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedMember, setSelectedMember] = useState('all');

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    try {
      const [timesheetsResponse, usersResponse] = await Promise.all([
        axios.get(`${API}/timesheet/team`),
        user.role === 'admin' ? axios.get(`${API}/users`) : Promise.resolve({ data: [] })
      ]);

      setTeamTimesheets(timesheetsResponse.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
      setTeamMembers(usersResponse.data || []);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch team data');
      setLoading(false);
    }
  };

  const filteredTimesheets = teamTimesheets.filter(timesheet => {
    if (selectedFilter === 'pending' && timesheet.is_approved) return false;
    if (selectedFilter === 'approved' && !timesheet.is_approved) return false;
    if (selectedMember !== 'all' && timesheet.user_id !== selectedMember) return false;
    return true;
  });

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getUserName = (userId) => {
    const member = teamMembers.find(m => m.id === userId);
    return member?.name || 'Unknown User';
  };

  const getLocationIcon = (location) => {
    switch (location) {
      case 'Bangalore': return '🏢';
      case 'Noida': return '🏗️';
      case 'Remote': return '🏠';
      default: return '📍';
    }
  };

  const getShiftIcon = (shift) => {
    switch (shift) {
      case '10:00-19:30': return '🌅';
      case '14:00-23:30': return '🌆';
      case '18:00-04:30': return '🌙';
      default: return '⏰';
    }
  };

  const handleApproval = async (timesheetId, approve) => {
    try {
      await axios.patch(`${API}/timesheet/${timesheetId}/approve`, { approved: approve });
      toast.success(`Timesheet ${approve ? 'approved' : 'rejected'} successfully`);
      fetchTeamData();
    } catch (error) {
      toast.error('Failed to update timesheet status');
    }
  };

  const exportData = () => {
    const csv = [
      ['Date', 'Employee', 'Location', 'Shift', 'Start Time', 'End Time', 'Hours', 'ROCKS/EPICS', 'Delivery Manager', 'Work Description', 'Status'],
      ...filteredTimesheets.map(entry => [
        formatDate(entry.date),
        getUserName(entry.user_id),
        entry.location,
        entry.shift,
        entry.start_time,
        entry.end_time,
        entry.hours_worked,
        entry.rocks_epic,
        entry.delivery_manager,
        entry.work_description,
        entry.is_approved ? 'Approved' : 'Pending'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `team-timesheets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48"></div>
        <div className="h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (user.role === 'employee') {
    return (
      <div className="text-center py-12">
        <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
        <p className="text-gray-600">You don't have permission to view team data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="team-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {user.role === 'admin' ? 'All Teams' : 'My Team'}
          </h1>
          <p className="text-gray-600">
            {user.role === 'admin' 
              ? 'Manage timesheets across all teams and locations' 
              : 'Manage your team members and approve their timesheets'
            }
          </p>
        </div>
        <Button 
          onClick={exportData}
          variant="outline"
          data-testid="export-button"
        >
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-emerald-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Entries</p>
                <p className="text-2xl font-bold text-gray-900">{teamTimesheets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900">
                  {teamTimesheets.reduce((sum, entry) => sum + entry.hours_worked, 0).toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center">
              <Filter className="h-8 w-8 text-amber-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Approval</p>
                <p className="text-2xl font-bold text-gray-900">
                  {teamTimesheets.filter(entry => !entry.is_approved).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center">
              <MapPin className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Locations</p>
                <p className="text-2xl font-bold text-gray-900">
                  {new Set(teamTimesheets.map(entry => entry.location)).size}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Filter team timesheets by status and team member</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                <SelectTrigger className="w-[180px]" data-testid="status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entries</SelectItem>
                  <SelectItem value="pending">Pending Approval</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {user.role === 'admin' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Team Member</label>
                <Select value={selectedMember} onValueChange={setSelectedMember}>
                  <SelectTrigger className="w-[200px]" data-testid="member-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Members</SelectItem>
                    {teamMembers.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Timesheets */}
      <Card>
        <CardHeader>
          <CardTitle>Team Timesheets</CardTitle>
          <CardDescription>
            Showing {filteredTimesheets.length} of {teamTimesheets.length} entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTimesheets.length > 0 ? (
            <div className="space-y-4">
              {filteredTimesheets.map((entry) => (
                <div 
                  key={entry.id} 
                  className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  data-testid={`team-entry-${entry.id}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-3">
                        <div className="font-medium text-gray-900">
                          {getUserName(entry.user_id)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(entry.date)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {entry.start_time} - {entry.end_time}
                        </div>
                        <Badge variant="secondary">
                          {entry.hours_worked}h
                        </Badge>
                        <div className="flex items-center space-x-1 text-sm">
                          <span>{getLocationIcon(entry.location)}</span>
                          <span>{entry.location}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-sm">
                          <span>{getShiftIcon(entry.shift)}</span>
                          <span>{entry.shift}</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div>
                          <span className="font-medium text-gray-700">ROCKS/EPICS:</span>
                          <p className="text-sm text-gray-600">{entry.rocks_epic}</p>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Delivery Manager:</span>
                          <p className="text-sm text-gray-600">{entry.delivery_manager}</p>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <span className="font-medium text-gray-700">Work Description:</span>
                        <p className="text-sm text-gray-600 mt-1">{entry.work_description}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3 ml-4">
                      <Badge 
                        variant={entry.is_approved ? "default" : "secondary"}
                        className={entry.is_approved ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                      >
                        {entry.is_approved ? 'Approved' : 'Pending'}
                      </Badge>
                      
                      {!entry.is_approved && user.role !== 'employee' && (
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            onClick={() => handleApproval(entry.id, true)}
                            data-testid={`approve-${entry.id}`}
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleApproval(entry.id, false)}
                            data-testid={`reject-${entry.id}`}
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No timesheets found</h3>
              <p className="text-gray-600">No timesheet entries match the selected filters.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TeamPage;