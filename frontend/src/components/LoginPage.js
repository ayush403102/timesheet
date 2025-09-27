import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { toast } from 'sonner';
import { Clock, MapPin, Users } from 'lucide-react';

const LoginPage = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await onLogin(formData.email, formData.password);
      
      if (result.success) {
        toast.success(`Welcome back! Your shift has been auto-detected as ${result.detected_shift}`);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        
        {/* Left Side - Brand & Features */}
        <div className="space-y-8 animate-fade-in">
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-gray-900 leading-tight">
              TimeTracker
              <span className="text-emerald-600"> Pro</span>
            </h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              Professional timesheet management for engineering teams across multiple locations and shifts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/70 backdrop-blur-sm border border-white/20 rounded-xl p-6 card-hover">
              <Clock className="h-8 w-8 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">Smart Shift Detection</h3>
              <p className="text-sm text-gray-600">Automatically detects your work shift based on login time</p>
            </div>
            
            <div className="bg-white/70 backdrop-blur-sm border border-white/20 rounded-xl p-6 card-hover">
              <MapPin className="h-8 w-8 text-blue-600 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">Multi-Location Support</h3>
              <p className="text-sm text-gray-600">Bangalore, Noida, and Remote work tracking</p>
            </div>
            
            <div className="bg-white/70 backdrop-blur-sm border border-white/20 rounded-xl p-6 card-hover">
              <Users className="h-8 w-8 text-amber-600 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">Team Management</h3>
              <p className="text-sm text-gray-600">Role-based access for employees, managers, and admins</p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-emerald-500 to-blue-600 rounded-xl p-6 text-white">
            <h3 className="font-semibold text-lg mb-2">Shift Timings</h3>
            <div className="space-y-2 text-emerald-100">
              <p>🌅 Morning: 10:00 AM - 7:30 PM</p>
              <p>🌆 Afternoon: 2:00 PM - 11:30 PM</p>
              <p>🌙 Night: 6:00 PM - 4:30 AM</p>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="flex justify-center lg:justify-end animate-slide-in">
          <Card className="w-full max-w-md glass shadow-xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold text-center">Welcome Back</CardTitle>
              <CardDescription className="text-center text-gray-600">
                Sign in to access your timesheet dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    data-testid="login-email-input"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="input-focus"
                    placeholder="john.doe@company.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    data-testid="login-password-input"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="input-focus"
                    placeholder="Enter your password"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full btn-primary" 
                  disabled={loading}
                  data-testid="login-submit-button"
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner mr-2" />
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-2 font-medium">Demo Accounts:</p>
                <div className="space-y-1 text-xs text-gray-500">
                  <p><span className="font-medium">Employee:</span> employee@company.com / password123</p>
                  <p><span className="font-medium">Manager:</span> manager@company.com / password123</p>
                  <p><span className="font-medium">Admin:</span> admin@company.com / password123</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;