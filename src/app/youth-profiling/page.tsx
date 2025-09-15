'use client';
import { useState, useEffect } from "react";
import Image from "next/image";
import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth";
import { collection, getDocs } from "firebase/firestore";
import { db } from '@/app/Firebase/firebase';

type Member = {
  id: string;
  name: string;
  birthday: string;
  address: string;
  email: string;
  contactNumber: string;
  civilStatus: string;
  youthAgeGroup: string;
  educationalBackground: string;
  youthClassification: string;
  workStatus: string;
  registeredSk: string;
  skAssembly: string;
  votedLastElection: string;
};

export default function YouthProfiling() {
  const [members, setMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "name",
    direction: "asc",
  });

  // Fetch data from Firestore
  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "ApprovedUsers"));
        const fetchedMembers: Member[] = querySnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${data.firstName || ""} ${data.middleName || ""} ${data.lastName || ""}`.trim(),
            birthday: data.birthday || "",
            address: data.barangay || "",
            email: data.email || "",
            contactNumber: data.contact || "",
            civilStatus: data.civilStatus || "",
            youthAgeGroup: data.youthAgeGroup || "",
            educationalBackground: data.educationalBackground || "",
            youthClassification: data.youthClassification || "",
            workStatus: data.workStatus || "",
            registeredSk: data.registeredSk || "",
            skAssembly: data.skAssembly || "",
            votedLastElection: data.votedLastElection || "",
          };
        });
        setMembers(fetchedMembers);
      } catch (error) {
        console.error("Error fetching members:", error);
      }
    };

    fetchMembers();
  }, []);

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const sortedMembers = [...members].sort((a, b) => {
    const aValue = a[sortConfig.key as keyof Member] || "";
    const bValue = b[sortConfig.key as keyof Member] || "";

    if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  const filteredMembers = sortedMembers.filter(
    (member) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDownload = () => {
    alert("Download initiated!");
  };

  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-semibold text-gray-800">Youth Profiling</h1>
          <p className="text-lg text-gray-600 mt-1">
            The hub for demographic information of the Katipunan ng Kabataan
          </p>
        </div>

        {/* White Card Container with Search & Download Button */}
        <div className="bg-white rounded-2xl shadow-md p-6 w-full overflow-x-auto max-w-full mb-1">
          {/* Search and Download Button Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-full sm:w-64 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#1167B1]"
            />
            <div className="flex gap-4">
              <button
                onClick={handleDownload}
                className="bg-[#1167B1] text-white px-4 py-2 rounded hover:bg-[#0e5a99] transition"
              >
                Download
              </button>
            </div>
          </div>

          {/* Table */}
          <table className="min-w-[800px] w-full text-sm text-left">
            <thead style={{ backgroundColor: "#1167B1" }} className="text-white font-semibold">
              <tr>
                {[
                  "name",
                  "birthday",
                  "address",
                  "email",
                  "contactNumber",
                  "civilStatus",
                  "youthAgeGroup",
                  "educationalBackground",
                  "workStatus",
                  "registeredSk",
                  "skAssembly",
                  "votedLastElection",
                ].map((key) => (
                  <th
                    key={key}
                    className="px-4 py-3 cursor-pointer w-[150px]"
                    onClick={() => handleSort(key)}
                  >
                    {key
                      .replace(/([A-Z])/g, " $1")
                      .replace(/^./, (str) => str.toUpperCase())}
                    <Image
                      src={
                        sortConfig.key === key && sortConfig.direction === "asc"
                          ? "/ArrowSortUp.svg"
                          : "/ArrowSortDown.svg"
                      }
                      alt="Sort Icon"
                      width={18}
                      height={18}
                      className="inline ml-1"
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, index) => (
                <tr key={member.id} className={index % 2 === 0 ? "bg-white" : "bg-[#e6f3ff]"}>
                  <td className="px-4 py-3">{member.name}</td>
                  <td className="px-4 py-3">{member.birthday}</td>
                  <td className="px-4 py-3">{member.address}</td>
                  <td className="px-4 py-3 text-[#1167B1]">{member.email}</td>
                  <td className="px-4 py-3">{member.contactNumber}</td>
                  <td className="px-4 py-3">{member.civilStatus}</td>
                  <td className="px-4 py-3">{member.youthAgeGroup}</td>
                  <td className="px-4 py-3">{member.educationalBackground}</td>
                  <td className="px-4 py-3">{member.workStatus}</td>
                  <td className="px-4 py-3">{member.registeredSk}</td>
                  <td className="px-4 py-3">{member.skAssembly}</td>
                  <td className="px-4 py-3">{member.votedLastElection}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Navbar />
      </div>
    </RequireAuth>
  );
}
