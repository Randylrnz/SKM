/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from "../../Components/Navbar";

interface Activity {
  id: number;
  time: string;
  action: string;
  details: string;
  date: string; // Format: YYYY-MM-DD
}

const ActivityLog = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<Activity[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(''); // State for selected date
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState<number | null>(null);

  // Dummy data for testing
  useEffect(() => {
    const dummyData = [
      {
        id: 1,
        time: '12:19 PM',
        action: 'You visited on Facebook',
        details: '"RIZZ Office and School Supplies"',
        date: '2025-08-07',
      },
      {
        id: 2,
        time: '12:19 PM',
        action: 'You visited on Facebook',
        details: '"Ryzza Mae Dizon"',
        date: '2025-08-07',
      },
      {
        id: 3,
        time: '11:59 AM',
        action: 'You searched Facebook',
        details: '"rizz pup"',
        date: '2025-08-06',
      },
      {
        id: 4,
        time: '11:43 AM',
        action: 'You searched Facebook',
        details: '"ryzza mae dizon"',
        date: '2025-08-06',
      },
      {
        id: 5,
        time: '9:47 AM',
        action: 'Randy Carlo Lorenzo shared a post.',
        details: 'Game Plan For The Game Jam!',
        date: '2025-07-07',
      },
      {
        id: 6,
        time: '8:54 AM',
        action: 'Randy Carlo Lorenzo reacted to John Dustin Santos\'s post.',
        details: 'sabi niyo pera, mga singungaling',
        date: '2025-07-06',
      },
    ];

    setActivities(dummyData);
    setFilteredActivities(dummyData); // Initially display all activities
  }, []);

  // Handle date change
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.value;
    setSelectedDate(selected);
    applyFilters(selected);
  };

  // Apply filters for the selected date
  const applyFilters = (date: string) => {
    const filtered = activities.filter((activity) => activity.date === date);
    setFilteredActivities(filtered);
  };

  // Handle delete activity
  const handleDelete = () => {
    if (activityToDelete !== null) {
      const updatedActivities = filteredActivities.filter(
        (activity) => activity.id !== activityToDelete
      );
      setFilteredActivities(updatedActivities);
      setShowConfirmationModal(false); // Close modal after deletion
    }
  };

  // Group activities by month and year
  const groupByMonthAndYear = (activities: Activity[]) => {
    const grouped: { [key: string]: Activity[] } = {};
    activities.forEach((activity) => {
      const monthYear = activity.date.slice(0, 7); // Extract the year and month (YYYY-MM)
      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }
      grouped[monthYear].push(activity);
    });
    return grouped;
  };

  const groupedActivities = groupByMonthAndYear(filteredActivities);

  const handleBack = () => {
    console.log('Back button clicked');
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Greeting Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-700">Kamusta!</h2>
          <h1 className="text-3xl font-bold text-[#1167B1]">Kabataan ng Marikina</h1>
        </div>
      </div>

      {/* Official Receipt Compilation */}
      <div className="w-full bg-white rounded-xl shadow-md">
        {/* Blue Header */}
        <div className="relative bg-[#1167B1] text-white px-6 py-4 rounded-t-xl flex items-center justify-between">
          <Link href="/transparency-report">
            <button className="absolute left-6 top-1/2 -translate-y-1/2 text-xl hover:opacity-80">
              ←
            </button>
          </Link>
          <h2 className="text-center text-3xl font-semibold flex-1">Activity Log</h2>

          {/* Calendar Filter */}
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="px-4 py-2 border rounded-md text-black bg-white"
          />
        </div>
      </div>

      {/* Activity Log (White Background Section) */}
      <div className="bg-white shadow-md rounded-md p-6">
        {/* Grouped Activities by Month and Year */}
        {Object.keys(groupedActivities).map((monthYear) => (
          <div key={monthYear}>
            <h3 className="text-lg font-semibold text-gray-800 mb-2 mt-4">
              {new Date(monthYear).toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h3>
            <div className="space-y-4">
              {groupedActivities[monthYear].map((activity) => (
                <div key={activity.id} className="flex justify-between items-center border-b py-4">
                  <div className="flex-1">
                    <div className="text-gray-500 text-sm">{activity.time}</div>
                    <div className="font-medium">{activity.action}</div>
                    <div className="text-gray-500">{activity.details}</div>
                  </div>

                  <button
                    onClick={() => {
                      setActivityToDelete(activity.id);
                      setShowConfirmationModal(true);
                    }}
                    className="text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      <div className="flex gap-4 w-full">
        <button
          onClick={() => setShowConfirmationModal(false)} // Close modal and cancel the action
          className="flex-1 w-full bg-[#FCD116] text-black text-xl font-bold py-3 rounded-md hover:bg-yellow-400"
        >
          Cancel
        </button>

        <button
          onClick={handleDelete} // Proceed with the deletion
          className="w-full bg-[#1167B1] text-white text-xl font-bold py-3 px-8 rounded-md hover:bg-[#0e5290]"
        >
          Confirm
        </button>
      </div>

      
      
      <Navbar></Navbar>
    </div>
  );
};

export default ActivityLog;
