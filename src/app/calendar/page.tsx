"use client";

import { useState } from "react";
import Navbar from "../Components/Navbar";


export default function Calendar() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState("19 May 2025");
  const [eventDescription, setEventDescription] = useState("No planned event for this date");

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sunday

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const isToday = (day: number) => {
    return (
      day === today.getDate() &&
      currentMonth === today.getMonth() &&
      currentYear === today.getFullYear()
    );
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800">Calendar</h1>
        <p className="text-lg text-gray-600 mt-1">
          Stay updated with upcoming events and activities.
        </p>
      </div>

      {/* Calendar Container */}
      <div className="bg-white rounded-2xl shadow-md">
        {/* Calendar Header */}
        <div className="flex justify-between items-center bg-[#1167B1] text-white px-6 py-3 rounded-t-2xl">
          <button onClick={handlePrevMonth} className="text-2xl font-bold hover:opacity-80">
            &lt;
          </button>
          <h2 className="text-xl font-bold">
            {monthNames[currentMonth]} {currentYear}
          </h2>
          <button onClick={handleNextMonth} className="text-2xl font-bold hover:opacity-80">
            &gt;
          </button>
        </div>

        {/* Weekdays */}
        <div className="bg-gray-100 p-4 rounded-b-xl">
          <div className="grid grid-cols-7 text-center font-semibold mb-2 text-gray-700">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tues</div>
            <div>Wed</div>
            <div>Thurs</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startDay }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const formattedDate = `${day} ${monthNames[currentMonth]} ${currentYear}`;

              return (
                <div
                  key={day}
                  className={`h-14 flex items-center justify-center text-sm rounded-lg cursor-pointer
                    border hover:bg-blue-100 ${
                      isToday(day) ? "bg-blue-200 font-bold text-[#1167B1]" : "bg-white"
                    }`}
                  onClick={() => {
                    setSelectedDate(formattedDate);
                    setEventDescription("No planned event for this date");
                  }}
                >
                  {String(day).padStart(2, "0")}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Event Details */}
      <div className="bg-white p-6 rounded-2xl shadow-md mt-6">
        <div className="flex items-center gap-6">
          <img
            src="/calendar.png"
            alt="Calendar"
            className="w-30 h-auto"
          />
          <div>
            <h2 className="text-xl font-bold text-[#1167B1] mb-1">{selectedDate}</h2>
            <p className="text-gray-500 italic">{eventDescription}</p>
          </div>
        </div>
      </div>
      <Navbar></Navbar>
    </div>    
  );
}
