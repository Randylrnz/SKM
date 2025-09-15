'use client';

import React, { useState } from 'react';
import AreaChartComponent from '../Components/AreaChart';
import BarChartComponent from '../Components/BarChart';
import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth"; // Import RequireAuth component

// Sample Data for Bar Charts
const educationalLevelData = [
  { name: 'Elementary Level', value: 300 },
  { name: 'Elementary Graduate', value: 500 },
  { name: 'High School level', value: 200 },
  { name: 'High School Graduate', value: 300 },
  { name: 'Vocational Graduate', value: 500 },
  { name: 'College Level', value: 200 },
  { name: 'College Graduate', value: 300 },
  { name: 'Masters Level', value: 500 },
  { name: 'Masters Graduate', value: 200 },
  { name: 'Doctorate Level', value: 500 },
  { name: 'Doctorate Graduate', value: 200 },
];

const youthClassificationData = [
  { name: 'In-School Youth', value: 350 },
  { name: 'Out-of-School Youth', value: 250 },
  { name: 'Working Youth', value: 100 },
  { name: 'Person w/ Disability', value: 350 },
  { name: 'Children in Conflict with Law', value: 250 },
  { name: 'Indigenous People', value: 100 },
];

const civilStatusData = [
  { name: 'Single', value: 400 },
  { name: 'Married', value: 200 },
  { name: 'Widowed', value: 50 },
  { name: 'Divorced', value: 30 },
  { name: 'Annulled', value: 50 },
  { name: 'Legally Separated', value: 30 },
];

const currentYear = new Date().getFullYear();
const year = [
  { name: `${currentYear - 1}`, value: 20 },
  { name: `${currentYear}`, value: 30 },
  { name: `${currentYear + 1}`, value: 40 },
  { name: `${currentYear + 2}`, value: 50},
];

const workLevelData = [
  { name: 'Employed', value: 300 },
  { name: 'Unemployed', value: 500 },
  { name: 'Self-employed', value: 200 },
  { name: 'Currently Looking for a Job', value: 150 },
  { name: 'Not Interested Looking for a Job', value: 150 },
];

const YouthInsightsDashboard: React.FC = () => {
  const [barangay, setBarangay] = useState('All');
  const [ageGroup, setAgeGroup] = useState('All');
  const [gender, setGender] = useState('All');
  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex flex-col gap-6 overflow-auto">
        {/* Header Section */}
        <div className="mb-6">
          <h1 className="text-3xl font-semibold text-gray-800">Youth Insights Dashboard</h1>
          <p className="text-lg text-gray-600 mt-2">
            Analyze youth data to inform development plans.
          </p>
        </div>

        {/* Filter Section */}
        <div className="filter-section bg-white rounded-xl shadow-lg overflow-hidden p-6 mt-[-10px] mb-0">
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Filter Audience by Demographics</h2>
          <div className="flex flex-wrap gap-4">
            {/* Barangay Dropdown */}
            <div className="flex flex-col flex-1 min-w-[190px] sm:min-w-[160px]">
              <label htmlFor="barangay" className="text-base font-bold text-[#002C84] mb-1">
                Barangay
              </label>
              <select
                name="barangay"
                id="barangay"
                className="p-2 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={barangay}
                onChange={(e) => setBarangay(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Barangka">Barangka</option>
                <option value="Calumpang">Calumpang</option>
                <option value="Concepcion Dos">Concepcion Dos</option>
                <option value="Concepcion Uno">Concepcion Uno</option>
                <option value="Fortune">Fortune</option>
                <option value="Industrial Valley Complex (IVC)">Industrial Valley Complex (IVC)</option>
                <option value="Jesus Dela Peña">Jesus Dela Peña</option>
                <option value="Malanday">Malanday</option>
                <option value="Marikina Heights">Marikina Heights</option>
                <option value="Nangka">Nangka</option>
                <option value="Parang">Parang</option>
                <option value="San Roque">San Roque</option>
                <option value="Santa Elena">Santa Elena</option>
                <option value="Santo Niño">Santo Niño</option>
                <option value="Tañong">Tañong</option>
                <option value="Tumana">Tumana</option>
              </select>
            </div>

             {/* Age Group Dropdown */}
            <div className="flex flex-col flex-1 min-w-[190px] sm:min-w-[160px]">
              <label htmlFor="ageGroup" className="text-base font-bold text-[#002C84] mb-1">
                Age Group
              </label>
              <select
                name="ageGroup"
                id="ageGroup"
                className="p-2 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Child Youth (15-17 yrs old)">Child Youth (15-17 yrs old)</option>
                <option value="Core Youth (18-24 yrs old)">Core Youth (18-24 yrs old)</option>
                <option value="Young Adult (25-30 yrs old)">Young Adult (25-30 yrs old)</option>
              </select>
            </div>

            {/* Gender Dropdown */}
            <div className="flex flex-col flex-1 min-w-[190px] sm:min-w-[160px]">
              <label htmlFor="gender" className="text-base font-bold text-[#002C84] mb-1">
                Gender
              </label>
              <select
                name="gender"
                id="gender"
                className="p-2 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>
        </div>

        {/* Youth Count (Filtered) Area Graph */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-700 mb-4">Youth Count (Filtered)</h3>
          <div className="flex justify-center">
            <AreaChartComponent data={year} />
          </div>
        </div>


        {/* Metrics Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-4"> {/* Reduced margin-bottom here */}
            <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Average Age (Filtered)</h3>
            <p className="text-5xl font-bold text-gray-800">24</p>
            <p className="text-sm text-gray-500 mt-2">Average age of matching youth</p>
          </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">SK Voter</h3>
            <p className="text-5xl font-bold text-gray-800">320</p>
            <p className="text-sm text-gray-500 mt-2">Registered SK voter</p>
          </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">National Voter</h3>
            <p className="text-5xl font-bold text-gray-800">320</p>
            <p className="text-sm text-gray-500 mt-2">Registered National Voters</p>
          </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Voted Last Election</h3>
            <p className="text-5xl font-bold text-gray-800">86</p>
            <p className="text-sm text-gray-500 mt-2">Participated in the Previous Election</p>
          </div>
                    <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Voted Last Election</h3>
            <p className="text-5xl font-bold text-gray-800">30</p>
            <p className="text-sm text-gray-500 mt-2">Participated in the Previous Election</p>
          </div>
                    <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Attended KK Assembly</h3>
            <p className="text-5xl font-bold text-gray-800">180</p>
            <p className="text-sm text-gray-500 mt-2">Attended the KK Assembly</p>
          </div>
                    <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Male Constituents</h3>
            <p className="text-5xl font-bold text-gray-800">100</p>
            <p className="text-sm text-gray-500 mt-2">Total male Kabataan</p>
          </div>
                            <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700">Female Constituents</h3>
            <p className="text-5xl font-bold text-gray-800">120</p>
            <p className="text-sm text-gray-500 mt-2">Total Female Kabataan</p>
          </div>
        </div>

{/* BarCharts Section */}
<div className="p-4"> {/* Added padding to the container for a bit of spacing */}
  <div className="flex gap-6 mb-4">
    <div className="bg-white rounded-xl shadow-lg p-6 w-full">
      <h3 className="text-base font-semibold text-gray-700 mb-4 break-words">Youth Classification</h3> {/* Smaller text and text wrapping */}
      <BarChartComponent youthClassificationData={youthClassificationData} />
    </div>
    <div className="bg-white rounded-xl shadow-lg p-6 w-full">
      <h3 className="text-base font-semibold text-gray-700 mb-4 break-words">Civil Status Distribution</h3> {/* Smaller text and text wrapping */}
      <BarChartComponent civilStatusData={civilStatusData} />
    </div>
  </div>

  <div className="flex gap-6 mb-4">
    <div className="bg-white rounded-xl shadow-lg p-6 w-full">
      <h3 className="text-base font-semibold text-gray-700 mb-4 break-words">Work Status Distribution</h3> {/* Smaller text and text wrapping */}
      <BarChartComponent WorkstatusData={workLevelData} />
    </div>
    <div className="bg-white rounded-xl shadow-lg p-6 w-full">
      <h3 className="text-base font-semibold text-gray-700 mb-4 break-words">Educational Status Distribution</h3> {/* Smaller text and text wrapping */}
      <BarChartComponent educationalLevelData={educationalLevelData} />
    </div>
  </div>
</div>
        <Navbar></Navbar>
      </div>
    </RequireAuth>
  );
};

export default YouthInsightsDashboard;
