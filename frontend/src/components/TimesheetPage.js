import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { toast } from 'sonner';
import { CalendarIcon, Clock, Plus, Edit, Trash } from 'lucide-react';
import { format } from 'date-fns';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TimesheetPage = ({ user }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rocksEpics, setRocksEpics] = useState([]);
  const [deliveryManagers, setDeliveryManagers] = useState([]);
  
  const [formData, setFormData] = useState({
    date: new Date(),
    start_time: '',
    end_time: '',
    work_description: '',
    rocks_epic: '',
    delivery_manager: ''
  });

  useEffect(() => {
    fetchTimesheetEntries();
    fetchDropdownData();
  }, []);

  const fetchTimesheetEntries = async () => {
    try {
      const response = await axios.get(`${API}/timesheet/my`);
      setEntries(response.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch timesheet entries');
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [rocksResponse, managersResponse] = await Promise.all([
        axios.get(`${API}/rocks-epics`),
        axios.get(`${API}/delivery-managers`)
      ]);
      
      setRocksEpics(rocksResponse.data.rocks_epics);
      setDeliveryManagers(managersResponse.data.delivery_managers);
    } catch (error) {
      console.error('Failed to fetch dropdown data:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.start_time || !formData.end_time) {
      toast.error('Please select both start and end times');
      return;
    }

    try {
      const submitData = {
        ...formData,
        date: format(formData.date, 'yyyy-MM-dd')
      };

      await axios.post(`${API}/timesheet`, submitData);
      toast.success('Timesheet entry added successfully!');
      
      setShowForm(false);
      setFormData({
        date: new Date(),
        start_time: '',
        end_time: '',
        work_description: '',
        rocks_epic: '',
        delivery_manager: ''
      });
      
      fetchTimesheetEntries();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add timesheet entry');
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateHours = (start, end) => {
    if (!start || !end) return 0;
    
    const startTime = new Date(`1970-01-01T${start}`);
    const endTime = new Date(`1970-01-01T${end}`);
    
    let diff = (endTime - startTime) / (1000 * 60 * 60);
    
    if (diff < 0) {
      diff += 24; // Handle overnight shifts
    }
    
    return diff.toFixed(1);
  };

  const getDefaultTimes = () => {
    const now = new Date();
    const hour = now.getHours();
    
    // Auto-suggest times based on shift
    if (user.shift === '10:00-19:30') {
      return { start: '10:00', end: '19:30' };
    } else if (user.shift === '14:00-23:30') {
      return { start: '14:00', end: '23:30' };
    } else if (user.shift === '18:00-04:30') {
      return { start: '18:00', end: '04:30' };
    }
    
    return { start: '', end: '' };
  };

  const suggestTimes = () => {
    const times = getDefaultTimes();
    setFormData(prev => ({
      ...prev,
      start_time: times.start,
      end_time: times.end
    }));
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48"></div>
        <div className="h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="timesheet-page">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Timesheet</h1>
          <p className="text-gray-600">Track your daily work hours and activities</p>
        </div>
        <Button 
          onClick={() => setShowForm(true)}
          className="btn-primary"
          data-testid="add-entry-button"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Entry
        </Button>
      </div>

      {/* New Entry Form */}
      {showForm && (
        <Card className="border-2 border-emerald-200">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-emerald-600" />
              <span>Add New Timesheet Entry</span>
            </CardTitle>
            <CardDescription>
              Record your work hours and activities for the selected date
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Selection */}
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        data-testid="date-picker-button"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.date ? format(formData.date, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={formData.date}
                        onSelect={(date) => handleInputChange('date', date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Shift Auto-fill */}
                <div className="space-y-2">
                  <Label>Your Shift: {user.shift}</Label>
                  <Button 
                    type="button"
                    variant="outline" 
                    onClick={suggestTimes}
                    className="w-full"
                    data-testid="suggest-times-button"
                  >
                    Auto-fill Shift Times
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Start Time */}
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => handleInputChange('start_time', e.target.value)}
                    data-testid="start-time-input"
                    required
                  />
                </div>

                {/* End Time */}
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => handleInputChange('end_time', e.target.value)}
                    data-testid="end-time-input"
                    required
                  />
                </div>

                {/* Calculated Hours */}
                <div className="space-y-2">
                  <Label>Total Hours</Label>
                  <div className="h-10 px-3 py-2 bg-gray-50 rounded-md border text-sm flex items-center">
                    {calculateHours(formData.start_time, formData.end_time)} hours
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* ROCKS/EPICS */}
                <div className="space-y-2">
                  <Label>ROCKS/EPICS</Label>
                  <Select 
                    value={formData.rocks_epic} 
                    onValueChange={(value) => handleInputChange('rocks_epic', value)}
                  >
                    <SelectTrigger data-testid="rocks-epics-select">
                      <SelectValue placeholder="Select ROCKS/EPICS" />
                    </SelectTrigger>
                    <SelectContent>
                      {rocksEpics.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Delivery Manager */}
                <div className="space-y-2">
                  <Label>Delivery Manager</Label>
                  <Select 
                    value={formData.delivery_manager} 
                    onValueChange={(value) => handleInputChange('delivery_manager', value)}
                  >
                    <SelectTrigger data-testid="delivery-manager-select">
                      <SelectValue placeholder="Select Delivery Manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {deliveryManagers.map((manager) => (
                        <SelectItem key={manager} value={manager}>
                          {manager}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Work Description */}
              <div className="space-y-2">
                <Label htmlFor="work_description">Work Description</Label>
                <Textarea
                  id="work_description"
                  value={formData.work_description}
                  onChange={(e) => handleInputChange('work_description', e.target.value)}
                  placeholder="Describe the work you did during this time period..."
                  data-testid="work-description-input"
                  className="min-h-[100px]"
                  required
                />
              </div>

              <div className="flex justify-end space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowForm(false)}
                  data-testid="cancel-entry-button"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="btn-primary"
                  data-testid="save-entry-button"
                >
                  Save Entry
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Entries List */}
      <Card>
        <CardHeader>
          <CardTitle>Timesheet Entries</CardTitle>
          <CardDescription>
            Your recorded work hours and activities ({entries.length} entries)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length > 0 ? (
            <div className="space-y-4">
              {entries.map((entry) => (
                <div 
                  key={entry.id} 
                  className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  data-testid={`timesheet-entry-${entry.id}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <div className="font-medium text-gray-900">
                          {formatDate(entry.date)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {entry.start_time} - {entry.end_time}
                        </div>
                        <div className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-sm font-medium">
                          {entry.hours_worked}h
                        </div>
                        <div className={`px-2 py-1 rounded text-sm ${
                          entry.is_approved 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {entry.is_approved ? 'Approved' : 'Pending'}
                        </div>
                      </div>
                      
                      <div className="text-gray-600 mb-2">
                        <span className="font-medium">ROCKS/EPICS:</span> {entry.rocks_epic}
                      </div>
                      
                      <div className="text-gray-600 mb-2">
                        <span className="font-medium">Delivery Manager:</span> {entry.delivery_manager}
                      </div>
                      
                      <div className="text-gray-700">
                        <span className="font-medium">Work Description:</span>
                        <p className="mt-1 text-sm">{entry.work_description}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      <Button variant="ghost" size="sm" data-testid={`edit-entry-${entry.id}`}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" data-testid={`delete-entry-${entry.id}`}>
                        <Trash className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No timesheet entries</h3>
              <p className="text-gray-600 mb-4">Start tracking your work by adding your first entry</p>
              <Button 
                onClick={() => setShowForm(true)}
                className="btn-primary"
                data-testid="add-first-entry-button"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Entry
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TimesheetPage;