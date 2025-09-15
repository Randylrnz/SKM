/* eslint-disable @typescript-eslint/no-unused-vars */
'use client'

import { useState, useEffect, useRef } from 'react'
import AgoraRTC, { 
  IAgoraRTCClient, 
  IAgoraRTCRemoteUser, 
  ICameraVideoTrack, 
  IMicrophoneAudioTrack,
  IRemoteAudioTrack,
  ClientRole
} from 'agora-rtc-sdk-ng'

// Replace with your actual Agora credentials
const AGORA_APP_ID = 'ea4c60414377440fa65172179c29901e'
const AGORA_TOKEN = null // Use null for testing, implement token server for production

interface User {
  uid: string
  name: string
  role: 'host' | 'speaker' | 'listener'
}

interface SpeakerRequest {
  uid: string
  name: string
  timestamp: number
}

export default function PodcastApp() {
  // Core state
  const [currentUser, setCurrentUser] = useState<User>({ uid: '', name: '', role: 'listener' })
  const [isJoined, setIsJoined] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [channelName, setChannelName] = useState('podcast-room')
  
  // Audio state
  const [isMuted, setIsMuted] = useState(false)
  const [isDeafened, setIsDeafened] = useState(false)
  
  // Users and requests
  const [remoteUsers, setRemoteUsers] = useState<Map<string, IAgoraRTCRemoteUser>>(new Map())
  const [speakers, setSpeakers] = useState<User[]>([])
  const [listeners, setListeners] = useState<User[]>([])
  const [speakerRequests, setSpeakerRequests] = useState<SpeakerRequest[]>([])
  
  const clientRef = useRef<IAgoraRTCClient | null>(null)
  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | null>(null)

  // Initialize Agora client
  useEffect(() => {
    clientRef.current = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' })
    
    const client = clientRef.current
    
    // Event listeners
    client.on('user-published', handleUserPublished)
    client.on('user-unpublished', handleUserUnpublished)
    client.on('user-joined', handleUserJoined)
    client.on('user-left', handleUserLeft)
    
    return () => {
      client.off('user-published', handleUserPublished)
      client.off('user-unpublished', handleUserUnpublished)
      client.off('user-joined', handleUserJoined)
      client.off('user-left', handleUserLeft)
    }
  }, [])

  const handleUserPublished = async (user: IAgoraRTCRemoteUser, mediaType: 'audio' | 'video') => {
    await clientRef.current?.subscribe(user, mediaType)
    
    if (mediaType === 'audio') {
      setRemoteUsers(prev => new Map(prev.set(user.uid.toString(), user)))
      user.audioTrack?.play()
    }
  }

  const handleUserUnpublished = (user: IAgoraRTCRemoteUser) => {
    setRemoteUsers(prev => {
      const newMap = new Map(prev)
      newMap.delete(user.uid.toString())
      return newMap
    })
  }

  const handleUserJoined = (user: IAgoraRTCRemoteUser) => {
    console.log('User joined:', user.uid)
  }

  const handleUserLeft = (user: IAgoraRTCRemoteUser) => {
    setRemoteUsers(prev => {
      const newMap = new Map(prev)
      newMap.delete(user.uid.toString())
      return newMap
    })
  }

  const joinChannel = async () => {
    if (!currentUser.name.trim()) {
      alert('Please enter your name')
      return
    }

    setIsLoading(true)
    const client = clientRef.current
    
    try {
      const uid = Date.now().toString()
      const newUser = { ...currentUser, uid }
      setCurrentUser(newUser)

      // Set client role based on user role (live mode supports host/audience roles)
      if (newUser.role === 'host' || newUser.role === 'speaker') {
        await client?.setClientRole('host')
      } else {
        await client?.setClientRole('audience')
      }

      await client?.join(AGORA_APP_ID, channelName, AGORA_TOKEN, uid)
      
      // Create and publish audio track for hosts and speakers
      if (newUser.role === 'host' || newUser.role === 'speaker') {
        localAudioTrackRef.current = await AgoraRTC.createMicrophoneAudioTrack()
        await client?.publish([localAudioTrackRef.current])
      }

      setIsJoined(true)
      
      // Add user to appropriate list
      if (newUser.role === 'host' || newUser.role === 'speaker') {
        setSpeakers(prev => [...prev, newUser])
      } else {
        setListeners(prev => [...prev, newUser])
      }
      
    } catch (error) {
      console.error('Failed to join channel:', error)
      alert('Failed to join podcast. Please check your settings.')
    } finally {
      setIsLoading(false)
    }
  }

  const leaveChannel = async () => {
    const client = clientRef.current
    
    try {
      if (localAudioTrackRef.current) {
        localAudioTrackRef.current.close()
        localAudioTrackRef.current = null
      }
      
      await client?.leave()
      setIsJoined(false)
      setRemoteUsers(new Map())
      setSpeakers([])
      setListeners([])
      setSpeakerRequests([])
      setCurrentUser({ uid: '', name: currentUser.name, role: 'listener' })
    } catch (error) {
      console.error('Failed to leave channel:', error)
    }
  }

  const toggleMute = async () => {
    if (localAudioTrackRef.current) {
      await localAudioTrackRef.current.setEnabled(isMuted)
      setIsMuted(!isMuted)
    }
  }

  const toggleDeafen = () => {
    setIsDeafened(!isDeafened)
    remoteUsers.forEach(user => {
      if (user.audioTrack) {
        user.audioTrack.setVolume(isDeafened ? 100 : 0)
      }
    })
  }

  const requestToSpeak = () => {
    if (currentUser.role === 'listener') {
      const request: SpeakerRequest = {
        uid: currentUser.uid,
        name: currentUser.name,
        timestamp: Date.now()
      }
      setSpeakerRequests(prev => [...prev, request])
    }
  }

  const approveRequest = async (requestUid: string) => {
    // Remove from requests
    setSpeakerRequests(prev => prev.filter(req => req.uid !== requestUid))
    
    // Move from listeners to speakers
    const listener = listeners.find(l => l.uid === requestUid)
    if (listener) {
      setListeners(prev => prev.filter(l => l.uid !== requestUid))
      setSpeakers(prev => [...prev, { ...listener, role: 'speaker' }])
    }
    
    // If this is the current user, update their role and enable audio
    if (requestUid === currentUser.uid) {
      setCurrentUser(prev => ({ ...prev, role: 'speaker' }))
      await clientRef.current?.setClientRole('host')
      localAudioTrackRef.current = await AgoraRTC.createMicrophoneAudioTrack()
      await clientRef.current?.publish([localAudioTrackRef.current])
    }
  }

  const denyRequest = (requestUid: string) => {
    setSpeakerRequests(prev => prev.filter(req => req.uid !== requestUid))
  }

  const demoteToListener = async (speakerUid: string) => {
    // Move from speakers to listeners
    const speaker = speakers.find(s => s.uid === speakerUid)
    if (speaker && speaker.role !== 'host') {
      setSpeakers(prev => prev.filter(s => s.uid !== speakerUid))
      setListeners(prev => [...prev, { ...speaker, role: 'listener' }])
    }
    
    // If this is the current user, update their role and disable audio
    if (speakerUid === currentUser.uid) {
      setCurrentUser(prev => ({ ...prev, role: 'listener' }))
      await clientRef.current?.setClientRole('audience')
      if (localAudioTrackRef.current) {
        await clientRef.current?.unpublish([localAudioTrackRef.current])
        localAudioTrackRef.current.close()
        localAudioTrackRef.current = null
      }
    }
  }

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-white/20 shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-violet-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Join Podcast</h1>
            <p className="text-white/70">Connect and engage in live conversations</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-white/90 text-sm font-medium mb-2">Your Name</label>
              <input
                type="text"
                value={currentUser.name}
                onChange={(e) => setCurrentUser(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="block text-white/90 text-sm font-medium mb-2">Channel Name</label>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
                placeholder="podcast-room"
              />
            </div>

            <div>
              <label className="block text-white/90 text-sm font-medium mb-3">Join as</label>
              <div className="grid grid-cols-3 gap-2">
                {(['host', 'speaker', 'listener'] as const).map((role) => (
                  <button
                    key={role}
                    onClick={() => setCurrentUser(prev => ({ ...prev, role }))}
                    className={`p-3 rounded-lg border transition-all ${
                      currentUser.role === role
                        ? 'bg-purple-500 border-purple-400 text-white'
                        : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={joinChannel}
              disabled={isLoading || !currentUser.name.trim()}
              className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2"></div>
                  Joining...
                </div>
              ) : (
                'Join Podcast'
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-sm border-b border-white/10 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-violet-500 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">#{channelName}</h1>
              <p className="text-white/60 text-sm">
                {currentUser.name} • {currentUser.role}
              </p>
            </div>
          </div>

          <button
            onClick={leaveChannel}
            className="px-4 py-2 bg-red-500/20 text-red-300 border border-red-400/20 rounded-lg hover:bg-red-500/30 transition-colors"
          >
            Leave
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Speaker Controls */}
            {(currentUser.role === 'host' || currentUser.role === 'speaker') && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                <h2 className="text-xl font-semibold text-white mb-4">Speaker Controls</h2>
                <div className="flex space-x-4">
                  <button
                    onClick={toggleMute}
                    className={`px-6 py-3 rounded-lg font-medium transition-all ${
                      isMuted 
                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/25' 
                        : 'bg-green-500 text-white shadow-lg shadow-green-500/25'
                    }`}
                  >
                    {isMuted ? '🔇 Unmute' : '🎙️ Mute'}
                  </button>
                  <button
                    onClick={toggleDeafen}
                    className={`px-6 py-3 rounded-lg font-medium transition-all ${
                      isDeafened 
                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25' 
                        : 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                    }`}
                  >
                    {isDeafened ? '🔊 Undeafen' : '🔇 Deafen'}
                  </button>
                </div>
              </div>
            )}

            {/* Listener Request */}
            {currentUser.role === 'listener' && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                <h2 className="text-xl font-semibold text-white mb-4">Listener Controls</h2>
                <button
                  onClick={requestToSpeak}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg"
                >
                  🙋‍♀️ Request to Speak
                </button>
                <button
                  onClick={toggleDeafen}
                  className={`ml-4 px-6 py-3 rounded-lg font-medium transition-all ${
                    isDeafened 
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25' 
                      : 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                  }`}
                >
                  {isDeafened ? '🔊 Undeafen' : '🔇 Deafen'}
                </button>
              </div>
            )}

            {/* Speakers */}
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">
                Speakers ({speakers.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {speakers.map((speaker) => (
                  <div key={speaker.uid} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${
                          speaker.role === 'host' ? 'bg-yellow-400' : 'bg-green-400'
                        }`}></div>
                        <span className="text-white font-medium">{speaker.name}</span>
                        <span className="text-xs px-2 py-1 bg-white/10 rounded text-white/70">
                          {speaker.role}
                        </span>
                      </div>
                      {currentUser.role === 'host' && speaker.role !== 'host' && (
                        <button
                          onClick={() => demoteToListener(speaker.uid)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Speaker Requests (Host Only) */}
            {currentUser.role === 'host' && speakerRequests.length > 0 && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Speaker Requests ({speakerRequests.length})
                </h3>
                <div className="space-y-3">
                  {speakerRequests.map((request) => (
                    <div key={request.uid} className="bg-white/5 rounded-lg p-4 border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-white font-medium">{request.name}</span>
                        <span className="text-xs text-white/50">
                          {new Date(request.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => approveRequest(request.uid)}
                          className="flex-1 px-3 py-2 bg-green-500/20 text-green-300 border border-green-400/20 rounded text-sm hover:bg-green-500/30 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => denyRequest(request.uid)}
                          className="flex-1 px-3 py-2 bg-red-500/20 text-red-300 border border-red-400/20 rounded text-sm hover:bg-red-500/30 transition-colors"
                        >
                          Deny
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Listeners */}
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-4">
                Listeners ({listeners.length})
              </h3>
              <div className="space-y-3">
                {listeners.map((listener) => (
                  <div key={listener.uid} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    <span className="text-white/80">{listener.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Connection Info */}
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-4">Connection</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/60">Status:</span>
                  <span className="text-green-400">Connected</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Channel:</span>
                  <span className="text-white">{channelName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Your ID:</span>
                  <span className="text-white/80">{currentUser.uid}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}