/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { db, auth } from "@/app/Firebase/firebase";
import {
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  doc,
  Timestamp,
  getDoc
} from "firebase/firestore";

import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth";

// --- Enhanced Member Type Definition ---
type Member = {
  id: string;
  skId: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  age: string;
  birthday: string;
  gender: string;
  contact: string;
  email: string;
  barangay: string;
  city: string;
  province: string;
  frontIDUrl: string;
  backIDUrl: string;
  isApproved: boolean;
  submittedAt: Timestamp | null;
};

type SortConfig = {
  key: keyof Member;
  direction: 'asc' | 'desc';
};

type ActionType = "approve" | "disapprove" | "none"; // change "" to "none"

// --- Loading Component ---
const LoadingSpinner = () => (
  <div className="flex justify-center items-center py-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1167B1]"></div>
  </div>
);

// --- Enhanced Main Component ---
export default function MemberApproval() {
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<Record<string, ActionType>>({}); // Use "none" as the default
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showConfirmAllModal, setShowConfirmAllModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [userPosition, setUserPosition] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingPosition, setIsLoadingPosition] = useState(true);

  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: 'firstName',
    direction: 'asc'
  });

  // --- Enhanced Fetch Members Function ---
  const fetchMembers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const querySnapshot = await getDocs(collection(db, "conUsers"));
      const memberList: Member[] = querySnapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          skId: data.skId || "",
          firstName: data.firstName || "",
          middleName: data.middleName || "",
          lastName: data.lastName || "",
          suffix: data.suffix || "",
          age: data.age || "",
          birthday: data.birthday || "",
          gender: data.gender || "",
          contact: data.contact || "",
          email: data.email || "",
          barangay: data.barangay || "",
          city: data.city || "",
          province: data.province || "",
          frontIDUrl: data.frontIDUrl || "",
          backIDUrl: data.backIDUrl || "",
          isApproved: data.isApproved || false,
          submittedAt: data.submittedAt || null,
        };
      });

      setMembers(memberList);
      setActions({});
    } catch (error) {
      console.error("Error fetching members: ", error);
      setError("Failed to fetch SK constituents. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // --- Enhanced Fetch User Position Function ---
  const fetchUserPosition = useCallback(async () => {
    setIsLoadingPosition(true);
    try {
      const user = auth.currentUser;
      console.log("Current user:", user);
      
      if (user) {
        console.log("Fetching position for user ID:", user.uid);
        const userDocRef = doc(db, "ApprovedUsers", user.uid);
        const userDoc = await getDoc(userDocRef);
        
        console.log("User document exists:", userDoc.exists());
        
        if (userDoc.exists()) {
          const data = userDoc.data();
          console.log("User document data:", data);
          console.log("Position field value:", data.position);
          
          setUserPosition(data.position || "");
          console.log("User position set to:", data.position);
        } else {
          console.log("User document does not exist in ApprovedUsers collection");
          setUserPosition("");
        }
      } else {
        console.log("No authenticated user found");
        setUserPosition("");
      }
    } catch (error) {
      console.error("Error fetching user position:", error);
      setError("Failed to fetch user permissions.");
    } finally {
      setIsLoadingPosition(false);
    }
  }, []);

  useEffect(() => {
    // Wait for auth state to be ready before fetching position
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        console.log("Auth state changed, user is authenticated:", user.uid);
        fetchUserPosition();
      } else {
        console.log("Auth state changed, no user authenticated");
        setUserPosition("");
        setIsLoadingPosition(false);
      }
    });

    fetchMembers();

    return () => unsubscribe();
  }, [fetchUserPosition, fetchMembers]);

  // --- Enhanced Sorting Logic ---
  const handleSort = (key: keyof Member) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortedMembers = () => {
    return [...members].sort((a, b) => {
      const aValue = a[sortConfig.key] || '';
      const bValue = b[sortConfig.key] || '';
      
      // Handle string comparison (case-insensitive)
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const aStr = aValue.toLowerCase();
        const bStr = bValue.toLowerCase();
        if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Default comparison
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // --- Enhanced Filtering Logic ---
  const getFilteredMembers = () => {
    const sortedMembers = getSortedMembers();
    if (!searchQuery.trim()) return sortedMembers;
    
    const query = searchQuery.toLowerCase().trim();
    return sortedMembers.filter((member) => {
      const fullName = [
        member.firstName, 
        member.middleName, 
        member.lastName, 
        (member.suffix && member.suffix.toLowerCase() !== 'n/a' ? member.suffix : '')
      ].filter(Boolean).join(" ").toLowerCase();
      
      const fullAddress = `${member.barangay} ${member.city} ${member.province}`.toLowerCase();
      
      return (
        fullName.includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.skId.toLowerCase().includes(query) ||
        member.contact.includes(query) ||
        fullAddress.includes(query)
      );
    });
  };

  // --- Enhanced Event Handlers ---
  const handleActionChange = (memberId: string, value: ActionType) => {
    setActions(prev => ({
      ...prev,
      [memberId]: value
    }));
  };

  const handleSelectAllAction = (action: ActionType) => {
    const filteredMembers = getFilteredMembers();
    const newActions: Record<string, ActionType> = {};
    filteredMembers.forEach(member => {
      newActions[member.id] = action;
    });
    setActions(newActions);
  };

  const handleClearActions = () => {
    setActions({});
  };

  const handleConfirmAll = () => {
    const hasActions = Object.values(actions).some((action) => action !== "none");
    if (hasActions) {
      setShowConfirmAllModal(true);
    } else {
      setError("Please select an action for at least one member.");
      setTimeout(() => setError(null), 3000);
    }
  };

  // --- Enhanced Action Handler ---
  const handleConfirmAllActions = async () => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const promises = members.map(async (member) => {
        const action = actions[member.id];
        if (!action || action === "none") return;

        const originalDocRef = doc(db, "conUsers", member.id);

        if (action === "approve") {
          const approvedDocRef = doc(db, "ApprovedUsers", member.id);
          const { id, ...memberData } = member;
          const approvedMemberData = {
            ...memberData,
            isApproved: true,
            approvedAt: Timestamp.now(),
          };
          await setDoc(approvedDocRef, approvedMemberData);
          await deleteDoc(originalDocRef);
        } else if (action === "disapprove") {
          await deleteDoc(originalDocRef);
        }
      });

      await Promise.all(promises);
      await fetchMembers();
      setShowConfirmAllModal(false);
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Error confirming actions: ", error);
      setError("An error occurred while processing actions. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getSortIcon = (columnKey: keyof Member) => {
    if (sortConfig.key !== columnKey) {
      return <span className="ml-1 text-gray-400">↕</span>;
    }
    return sortConfig.direction === "asc" ? 
      <span className="ml-1">↑</span> : 
      <span className="ml-1">↓</span>;
  };

  const filteredMembers = getFilteredMembers();
  const selectedActionsCount = Object.values(actions).filter(action => action !== "none").length;

  const formatFullName = (member: Member) => {
    return [
      member.firstName, 
      member.middleName, 
      member.lastName, 
      (member.suffix && member.suffix.toLowerCase() !== 'n/a' ? member.suffix : '')
    ].filter(Boolean).join(" ");
  };

  const formatFullAddress = (member: Member) => {
    return `${member.barangay}, ${member.city}, ${member.province}`;
  };

  if (isLoadingPosition) {
    return (
      <RequireAuth>
        <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </RequireAuth>
    );
  }

  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-semibold text-black">Member Approval</h1>
          <p className="text-lg text-gray-800 mt-1">
            Reviewing and managing member requests ({filteredMembers.length} constituents)
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        {/* Main Content Card */}
        <div className="bg-white rounded-2xl shadow-md p-6 w-full overflow-x-auto">
          <h1 className="text-lg font-semibold text-black mb-4">SK Constituents List</h1>
          
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
            <div className="flex flex-col sm:flex-row gap-2 flex-1">
              <input
                type="text"
                placeholder="Search by name, email, SK ID, contact, or address..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 text-sm flex-1 min-w-64"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleSelectAllAction("approve")}
                  className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 transition whitespace-nowrap"
                >
                  Select All Approve
                </button>
                <button
                  onClick={() => handleSelectAllAction("disapprove")}
                  className="bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700 transition whitespace-nowrap"
                >
                  Select All Disapprove
                </button>
                <button
                  onClick={handleClearActions}
                  className="bg-gray-600 text-white px-3 py-2 rounded text-sm hover:bg-gray-700 transition whitespace-nowrap"
                >
                  Clear All
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {selectedActionsCount > 0 && (
                <span className="text-sm text-gray-600">
                  {selectedActionsCount} action{selectedActionsCount !== 1 ? 's' : ''} selected
                </span>
              )}
              <button
                onClick={handleConfirmAll}
                disabled={selectedActionsCount === 0 || isProcessing}
                className="bg-[#1167B1] text-white px-4 py-2 rounded hover:bg-[#0e5a99] transition disabled:bg-gray-400 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {isProcessing ? "Processing..." : "Confirm Actions"}
              </button>
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[1000px] w-full text-sm text-left">
                <thead style={{ backgroundColor: "#1167B1" }} className="text-white font-semibold">
                  <tr>
                    <th 
                      className="px-4 py-3 cursor-pointer hover:bg-[#0e5a99] transition"
                      onClick={() => handleSort('firstName')}
                    >
                      Name {getSortIcon('firstName')}
                    </th>
                    <th 
                      className="px-4 py-3 cursor-pointer hover:bg-[#0e5a99] transition"
                      onClick={() => handleSort('skId')}
                    >
                      SK ID {getSortIcon('skId')}
                    </th>
                    <th 
                      className="px-4 py-3 cursor-pointer hover:bg-[#0e5a99] transition"
                      onClick={() => handleSort('birthday')}
                    >
                      Birthday {getSortIcon('birthday')}
                    </th>
                    <th 
                      className="px-4 py-3 cursor-pointer hover:bg-[#0e5a99] transition"
                      onClick={() => handleSort('barangay')}
                    >
                      Address {getSortIcon('barangay')}
                    </th>
                    <th 
                      className="px-4 py-3 cursor-pointer hover:bg-[#0e5a99] transition"
                      onClick={() => handleSort('email')}
                    >
                      Email {getSortIcon('email')}
                    </th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">ID Picture</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                        {searchQuery ? "No constituents found matching your search." : "No constituents available."}
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member, index) => (
                      <tr key={member.id} className={index % 2 === 0 ? "bg-white" : "bg-[#e6f3ff]"}> 
                        <td className="px-4 py-3 text-black font-medium">{formatFullName(member)}</td>
                        <td className="px-4 py-3 text-black font-mono">{member.skId}</td>
                        <td className="px-4 py-3 text-black">{member.birthday}</td>
                        <td className="px-4 py-3 text-black">{formatFullAddress(member)}</td>
                        <td className="px-4 py-3 text-black">{member.email}</td>
                        <td className="px-4 py-3 text-black">{member.contact}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setSelectedMember(member)}
                            className="bg-[#1167B1] text-white text-xs px-3 py-1 rounded hover:bg-[#0e5a99] transition"
                          >
                            View ID
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={actions[member.id] || "none"}
                            onChange={(e) => handleActionChange(member.id, e.target.value as ActionType)}
                            className={`border px-3 py-2 rounded text-sm w-full text-black font-semibold transition ${
                              actions[member.id] === 'approve' 
                                ? 'border-green-500 bg-green-50' 
                                : actions[member.id] === 'disapprove' 
                                ? 'border-red-500 bg-red-50' 
                                : 'border-gray-300'
                            }`}
                          >
                            <option value="none">Select Action</option>
                            <option value="approve">✓ Approve</option>
                            <option value="disapprove">✗ Disapprove</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* --- Enhanced ID Modal --- */}
        {selectedMember && (
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#e7f0fa] rounded-2xl w-full max-w-4xl max-h-[90vh] p-6 shadow-lg border-2 border-[#0A2F7A] relative overflow-y-auto">
              <button
                onClick={() => setSelectedMember(null)}
                className="absolute top-4 right-4 text-white bg-red-600 rounded-full w-8 h-8 flex items-center justify-center font-bold hover:bg-red-700 transition z-10"
              >
                ✕
              </button>
              
              <h2 className="text-2xl font-bold text-black mb-6 text-center pr-12">
                ID Documents - {formatFullName(selectedMember)}
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="flex flex-col items-center">
                  <div className="w-full aspect-video flex items-center justify-center border-2 border-[#0A2F7A] rounded-lg p-2 bg-white relative">
                    {selectedMember.frontIDUrl ? (
                      <Image
                        src={selectedMember.frontIDUrl}
                        alt="Front ID"
                        fill
                        className="object-contain rounded"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const nextElement = e.currentTarget.parentElement?.querySelector('.error-message');
                          if (nextElement) nextElement.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    {!selectedMember.frontIDUrl && (
                      <p className="text-gray-500">No Front ID Image Available</p>
                    )}
                    <p className="text-gray-500 error-message hidden absolute inset-0 flex items-center justify-center">
                      Failed to load Front ID Image
                    </p>
                  </div>
                  <span className="mt-3 text-center text-black font-semibold">Front ID</span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-full aspect-video flex items-center justify-center border-2 border-[#0A2F7A] rounded-lg p-2 bg-white relative">
                    {selectedMember.backIDUrl ? (
                      <Image
                        src={selectedMember.backIDUrl}
                        alt="Back ID"
                        fill
                        className="object-contain rounded"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const nextElement = e.currentTarget.parentElement?.querySelector('.error-message');
                          if (nextElement) nextElement.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    {!selectedMember.backIDUrl && (
                      <p className="text-gray-500">No Back ID Image Available</p>
                    )}
                    <p className="text-gray-500 error-message hidden absolute inset-0 flex items-center justify-center">
                      Failed to load Back ID Image
                    </p>
                  </div>
                  <span className="mt-3 text-center text-black font-semibold">Back ID</span>
                </div>
              </div>

              {/* Additional member info */}
              <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200">
                <h3 className="font-semibold text-black mb-3">Constituent Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-700">
                  <div><span className="font-medium">SK ID:</span> {selectedMember.skId}</div>
                  <div><span className="font-medium">Age:</span> {selectedMember.age}</div>
                  <div><span className="font-medium">Gender:</span> {selectedMember.gender}</div>
                  <div><span className="font-medium">Contact:</span> {selectedMember.contact}</div>
                  <div><span className="font-medium">Email:</span> {selectedMember.email}</div>
                  <div><span className="font-medium">Birthday:</span> {selectedMember.birthday}</div>
                </div>
                <div className="mt-2">
                  <div><span className="font-medium">Address:</span> {formatFullAddress(selectedMember)}</div>
                </div>
                {selectedMember.submittedAt && (
                  <div className="mt-2">
                    <div><span className="font-medium">Submitted:</span> {selectedMember.submittedAt.toDate().toLocaleDateString()}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- Enhanced Confirmation Modal --- */}
        {showConfirmAllModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#e7f0fa] rounded-2xl w-full max-w-md p-6 shadow-lg border-2 border-[#0A2F7A] relative">
              <button 
                onClick={() => setShowConfirmAllModal(false)} 
                className="absolute top-4 right-4 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-700 transition"
                disabled={isProcessing}
              >
                ✕
              </button>
              
              <h2 className="text-2xl font-bold text-black mb-4 text-center mt-2">Confirm Actions</h2>
              
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-sm text-yellow-800 text-center">
                  You are about to process {selectedActionsCount} action{selectedActionsCount !== 1 ? 's' : ''} for SK constituents. This cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowConfirmAllModal(false)} 
                  className="flex-1 bg-gray-500 text-white text-lg font-semibold py-3 rounded-md hover:bg-gray-600 transition"
                  disabled={isProcessing}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleConfirmAllActions} 
                  className="flex-1 bg-[#1167B1] text-white text-lg font-semibold py-3 rounded-md hover:bg-[#0e5290] transition disabled:bg-gray-400"
                  disabled={isProcessing}
                >
                  {isProcessing ? "Processing..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- Enhanced Success Modal --- */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#e7f0fa] rounded-2xl w-full max-w-md p-6 shadow-lg border-2 border-[#0A2F7A] relative">
              <button 
                onClick={() => setShowSuccessModal(false)} 
                className="absolute top-4 right-4 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-700 transition"
              >
                ✕
              </button>
              
              <div className="text-center">
                <div className="mx-auto mb-4 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 text-2xl">✓</span>
                </div>
                <h2 className="text-2xl font-bold text-black mb-2">Success!</h2>
                <p className="text-gray-600 mb-4">
                  All actions have been processed successfully. The constituents list has been updated.
                </p>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="bg-[#1167B1] text-white px-6 py-2 rounded-md hover:bg-[#0e5290] transition"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* {userPosition === "SK President" && <OfficersApproval />} */}

      <Navbar />
    </RequireAuth>
  );
}
