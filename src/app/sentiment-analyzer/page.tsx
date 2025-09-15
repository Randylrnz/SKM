'use client';

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image"; 
import { db } from '@/app/Firebase/firebase';  // Import Firebase config
import { collection, getDocs } from "firebase/firestore";  // Firestore methods
import Sentiment from 'sentiment'; // Import sentiment library
import Navbar from "../Components/Navbar";

const SentimentAnalyzer = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({
    key: 'name',
    direction: 'asc',
  });

  interface EventData {
    id: string;
    name: string;
    feedbackCount: number;
    sentiment: string;
  }
  const [data, setData] = useState<EventData[]>([]);

  // Initialize Sentiment instance using useMemo for stability
  const sentiment = useMemo(() => new Sentiment(), []);

  // Fetch data from Firebase
  const fetchData = useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "communityEvents"));  // "communityEvents" is the Firestore collection name
      // Analyze sentiment for each feedback and update data directly to EventData shape
      const analyzedData = querySnapshot.docs.map((doc) => {
        const item = doc.data();
        const feedbackSentiment = sentiment.analyze(item.name); // Assume event name is the text to analyze
        const sentimentScore = feedbackSentiment.score; // Score indicating positive/negative sentiment

        let sentimentLabel = "Neutral"; // Default neutral sentiment
        if (sentimentScore > 0) sentimentLabel = "Positive";
        if (sentimentScore < 0) sentimentLabel = "Negative";

        return { id: doc.id, name: item.name, feedbackCount: item.feedbackCount, sentiment: sentimentLabel };
      });

      setData(analyzedData);
    } catch (error) {
      console.error("Error fetching data from Firestore:", error);
    }
  }, [sentiment]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = data.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())  // Filter by event name
  );

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortConfig.key as keyof typeof a];
    const bValue = b[sortConfig.key as keyof typeof b];

    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800">Sentiment Analyzer</h1>
        <p className="text-lg text-gray-600 mt-1">
          The hub for feedback analysis showcases insights from Community Events participants.
        </p>
      </div>

      {/* White Container for Search and Table */}
      <div className="w-full bg-white rounded-xl shadow-md p-6">
        <h1 className="text-lg font-semibold text-gray-800 mb-4">
          Responses from the Feedback Form of Community Events
        </h1>
        
        {/* Search Row */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <input
            type="text"
            placeholder="Search by event name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-full sm:w-64 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#1167B1]"
          />
        </div>

        {/* Table Container with Overflow Scroll */}
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full text-sm text-left">
            <thead style={{ backgroundColor: "#1167B1" }} className="text-white font-semibold">
              <tr>
                <th
                  className="px-6 py-4 cursor-pointer whitespace-nowrap"
                  onClick={() => handleSort('id')}
                >
                  Feedback ID
                  <span className="ml-1 inline-flex items-center" style={{ transform: 'translateY(4px)' }}>
                    {sortConfig.key === 'id' && sortConfig.direction === 'asc' ? (
                      <Image src="/ArrowSortUp.svg" alt="Sort Up" width={16} height={16} />
                    ) : (
                      <Image src="/ArrowSortDown.svg" alt="Sort Down" width={16} height={16} />
                    )}
                  </span>
                </th>
                <th
                  className="px-6 py-4 cursor-pointer whitespace-nowrap"
                  onClick={() => handleSort('name')}
                >
                  Community Event Name
                  <span className="ml-1 inline-flex items-center" style={{ transform: 'translateY(4px)' }}>
                    {sortConfig.key === 'name' && sortConfig.direction === 'asc' ? (
                      <Image src="/ArrowSortUp.svg" alt="Sort Up" width={16} height={16} />
                    ) : (
                      <Image src="/ArrowSortDown.svg" alt="Sort Down" width={16} height={16} />
                    )}
                  </span>
                </th>
                <th className="px-6 py-4 whitespace-nowrap text-center">Feedback Count</th>
                <th className="px-6 py-4 whitespace-nowrap text-center">Overall Sentiment</th>
                <th className="px-6 py-4 pl-0 whitespace-nowrap text-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {sortedData.map((item, index) => (
                <tr key={index} className={`${index % 2 === 1 ? 'bg-[#DDF1FF]' : 'bg-white'}`}>
                  <td className="px-6 py-4 font-semibold">{item.id}</td>
                  <td className="px-6 py-4">{item.name}</td>
                  <td className="px-6 py-4 text-center">{item.feedbackCount}</td>
                  <td
                    className={`px-6 py-4 text-center font-semibold ${
                      item.sentiment === "Positive"
                        ? "text-green-600"
                        : item.sentiment === "Negative"
                        ? "text-red-600"
                        : "text-gray-600"
                    }`}
                  >
                    {item.sentiment}
                  </td>
                  <td className="px-6 py-4 flex justify-end gap-2">
                    <button className="bg-[#FCD116] text-black px-4 py-1 rounded text-sm hover:bg-[#E3BC14]">
                      View
                    </button>
                    <button className="bg-[#1167B1] text-white px-4 py-1 rounded text-sm hover:bg-[#0E5290]">
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Navbar></Navbar>
    </div>
  );
};

export default SentimentAnalyzer;
