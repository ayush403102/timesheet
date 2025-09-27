import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Clock, 
  Users, 
  Settings, 
  MapPin,
  Timer
} from 'lucide-react';

const Sidebar = ({ user }) => {
  const location = useLocation();

  const menuItems = [
    {
      title: 'Dashboard',
      icon: LayoutDashboard,
      path: '/',
      roles: ['employee', 'manager', 'admin']
    },
    {
      title: 'My Timesheet',
      icon: Clock,
      path: '/timesheet',
      roles: ['employee', 'manager', 'admin']
    },
    {
      title: 'Team Management',
      icon: Users,
      path: '/team',
      roles: ['manager', 'admin']
    }
  ];

  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(user.role)
  );

  const getShiftIcon = (shift) => {
    switch (shift) {
      case '10:00-19:30': return '🌅';
      case '14:00-23:30': return '🌆'; 
      case '18:00-04:30': return '🌙';
      default: return '⏰';
    }
  };

  const getLocationIcon = (location) => {
    switch (location) {
      case 'Bangalore': return '🏢';
      case 'Noida': return '🏗️';
      case 'Remote': return '🏠';
      default: return '📍';
    }
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 shadow-lg flex flex-col">
      {/* Logo & Brand */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-lg flex items-center justify-center">
            <Timer className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">TimeTracker Pro</h1>
            <p className="text-xs text-gray-500">Engineering Teams</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center">
            <span className="text-white font-semibold text-sm">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user.role}</p>
          </div>
        </div>
        
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Location</span>
            <span className="flex items-center space-x-1">
              <span>{getLocationIcon(user.location)}</span>
              <span className="text-gray-700 font-medium">{user.location}</span>
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Shift</span>
            <span className="flex items-center space-x-1">
              <span>{getShiftIcon(user.shift)}</span>
              <span className="text-gray-700 font-medium">{user.shift}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`
                    flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive 
                      ? 'bg-emerald-50 text-emerald-700 border-r-2 border-emerald-500' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }
                  `}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                  <span>{item.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
            <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span>System Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;