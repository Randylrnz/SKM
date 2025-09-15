'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth"; // Import RequireAuth component

type Preview = {
  type: 'image' | 'file';
  src: string; // data URL for image, empty for file
  name?: string;
};

type ChatMessage = {
  id: number;
  nickname: string;
  text?: string;
  file?: Preview[];
  sender: 'me' | 'other';
  time: string;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, nickname: 'Alice', text: 'Hello!', sender: 'other', time: '10:30 AM' },
    { id: 2, nickname: 'You', text: 'Hi Alice!', sender: 'me', time: '10:31 AM' },
  ]);

  const [text, setText] = useState('');
  const [preview, setPreview] = useState<Preview[]>([]); // Changed to an array for multiple previews
  const [nextId, setNextId] = useState(3);
  const [infoOpen, setInfoOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
  }, [text]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newPreviews: Preview[] = [];
    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          newPreviews.push({ type: 'image', src: reader.result as string, name: file.name });
          setPreview((prev) => [...prev, ...newPreviews]); // Append new previews
        };
        reader.readAsDataURL(file);
      } else {
        newPreviews.push({ type: 'file', src: '', name: file.name });
        setPreview((prev) => [...prev, ...newPreviews]); // Append new previews
      }
    });

    e.currentTarget.value = '';
  };

  const removePreview = (index: number) => {
    const updatedPreviews = preview.filter((_, i) => i !== index);
    setPreview(updatedPreviews);
  };

  const send = () => {
    if (!text.trim() && preview.length === 0) return;

    const msg: ChatMessage = {
      id: nextId,
      nickname: 'You',
      text: text.trim() || undefined,
      file: preview.length > 0 ? [...preview] : undefined,
      sender: 'me',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((s) => [...s, msg]);
    setNextId((n) => n + 1);
    setText('');
    setPreview([]); // Clear preview after sending

    // demo reply (optional; remove in production)
    setTimeout(() => {
      setMessages((s) => [
        ...s,
        {
          id: nextId + 1,
          nickname: 'Other User',
          text: 'Nice, got it!',
          sender: 'other',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setNextId((n) => n + 2);
    }, 800);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // When Enter is pressed without Alt or Shift, send the message
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      send(); // Call the send function
    } 
    // When Alt + Enter is pressed, create a new line
    else if (e.key === 'Enter' && e.altKey) {
      e.preventDefault();
      setText((t) => t + '\n'); // Add a newline
    }
  };

  const openModal = (image: string) => {
    setSelectedImage(image);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedImage(null);
  };

  const downloadImage = (src: string, name: string | undefined) => {
    const link = document.createElement('a');
    link.href = src;
    link.download = name || 'image';
    link.click();
  };

  return (
    <RequireAuth>
      <div className="flex min-h-screen bg-[#e7f0fa]">
        <div className="ml-[260px] flex-1 flex">
          <div className={`flex flex-col ${infoOpen ? 'w-[calc(100%-18rem)]' : 'w-full'}`}>
            <div className="sticky top-0 z-20 bg-white border-b">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 relative">
                    <Image src="/CommunityGroupIcon.png" alt="group" fill className="object-cover rounded-full" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-gray-800">SK Community Group</div>
                    <div className="text-sm text-gray-500">A Safe Space for SK Constituents</div>
                  </div>
                </div>

                <button
                  onClick={() => setInfoOpen((v) => !v)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-300 hover:bg-gray-400 text-gray-600"
                  aria-label="Group info"
                >
                  i
                </button>
              </div>
            </div>

            <div className="flex-1 px-4 py-4 overflow-y-auto max-h-[calc(100vh-160px)]">
              <div className="flex flex-col gap-4">
                {messages.length === 0 ? (
                  <div className="text-center text-gray-400">No messages yet. Start the conversation!</div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}>
                      <span className="text-xs text-gray-500 mb-1">{m.nickname}</span>

                      {m.file && m.file.length > 0 && (
                        <div className="flex flex-col gap-2 space-x-0 items-end">
                          {m.file.map((f, index) => (
                            <div key={index} className="relative">
                              {f.type === 'image' ? (
                                <img
                                  src={f.src}
                                  alt={f.name || 'image'}
                                  className="rounded-md object-cover max-w-[150px] max-h-[150px] mb-2 cursor-pointer"
                                  onClick={() => openModal(f.src)}
                                />
                              ) : (
                                <a
                                  href={f.src} // The URL of the file
                                  download={f.name} // The name of the file that will be saved
                                  className="p-2 rounded-md bg-gray-100 text-gray-700 inline-block mb-2 cursor-pointer"
                                >
                                  📄 {f.name}
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {m.text && (
                        <div
                          className={`rounded-lg p-3 max-w-[70%] break-words ${m.sender === 'me' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-800'}`}
                        >
                          <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                        </div>
                      )}

                      <span className="text-xs text-gray-400 mt-1">{m.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>


            <div className="sticky bottom-0 z-20 bg-white border-t px-4 py-3">
              <div className="flex items-center gap-3">
                <label className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 cursor-pointer">
                  <input ref={fileInputRef} onChange={onFileChange} type="file" accept="image/*,*/*" multiple className="hidden" />
                  <Image src="/AttachedFileIcon.svg" alt="attach" width={22} height={22} />
                </label>

                <div className="flex-1">
                  <div className="relative flex items-center">
                    <textarea
                      ref={textareaRef}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={onKeyDown}
                      placeholder="Type your message..."
                      className="flex-1 resize-none outline-none bg-white rounded-full px-4 py-2 text-sm leading-5 max-h-[200px]"
                      rows={1}
                    />

                    <div className="absolute right-2 flex items-center gap-2">
                      {preview.length > 0 && (
                        <div className="flex gap-2 space-x-2">
                          {preview.map((f, index) => (
                            <div key={index} className="relative">
                              {f.type === 'image' ? (
                                <div className="w-10 h-10 rounded-md overflow-hidden border">
                                  <img src={f.src} alt={f.name} className="object-cover w-full h-full" />
                                  <button
                                    onClick={() => removePreview(index)}
                                    title="Remove preview"
                                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-black text-white text-xs flex items-center justify-center"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : (
                                <div className="w-28 h-10 rounded-md overflow-hidden border flex items-center px-2 text-xs bg-gray-50">
                                  <div className="truncate max-w-[140px]">{f.name}</div>
                                  <button
                                    onClick={() => removePreview(index)}
                                    title="Remove preview"
                                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-black text-white text-xs flex items-center justify-center"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        onClick={send}
                        className="w-10 h-10 rounded-full bg-[#1167B1] flex items-center justify-center hover:bg-blue-600"
                        aria-label="Send"
                      >
                        <Image src="/SendIcon.svg" alt="send" width={18} height={18} />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-gray-400 mt-2">
                    Press <kbd className="px-1 rounded bg-gray-100">Alt + Enter</kbd> for newline — <kbd className="px-1 rounded bg-gray-100">Enter</kbd> to send.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {infoOpen && (
            <aside className="w-72 bg-white border-l" style={{ boxShadow: '-4px 0 12px rgba(0,0,0,0.05)' }}>
              <div className="p-4 flex flex-col h-full">
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 relative mb-2">
                    <Image src="/CommunityGroupIcon.png" alt="group" fill className="object-cover rounded-full" />
                  </div>
                  <h3 className="font-semibold text-gray-800">Group Information</h3>
                  <p className="text-sm text-gray-600 text-center mt-2">
                    This is a safe space where everyone can openly express themselves without fear of judgment.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto mt-4">
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-[#1167B1]">Media Shared</p>
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {messages.some((m) => m.file?.some((f) => f.type === 'image')) ? (
                        messages
                          .flatMap((m) => m.file?.filter((f) => f.type === 'image') || [])
                          .map((m, index) => (
                            <div
                              key={index}
                              className="w-full h-20 bg-gray-100 rounded-md overflow-hidden cursor-pointer"
                              onClick={() => openModal(m.src)} // Trigger modal when image is clicked
                            >
                              <img src={m.src || ''} alt={m.name} className="object-cover w-full h-full" />
                            </div>
                          ))
                      ) : (
                        <p className="text-sm text-gray-500 italic">No media yet.</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-[#1167B1]">Files Shared</p>
                    <div className="mt-2">
                      {messages.some((m) => m.file?.some((f) => f.type === 'file')) ? (
                        messages
                          .flatMap((m) => m.file?.filter((f) => f.type === 'file') || [])
                          .map((m, index) => (
                            <div key={index} className="mb-2 p-2 bg-gray-100 rounded-md text-gray-700">
                              {/* File icon and name */}
                              <div className="flex items-center space-x-2">
                                <img
                                  src="/file.svg"
                                  alt="File Icon"
                                  className="w-5 h-5"
                                  style={{
                                    filter: 'invert(35%) sepia(100%) saturate(5287%) hue-rotate(196deg) brightness(95%) contrast(90%)',
                                  }}
                                />
                                <a
                                  href={m.src} // Ensure this is the path or URL to the file
                                  download={m.name} // Trigger download with the file name
                                  className="truncate max-w-[200px] text-[#1167B1] text-right hover:underline"
                                >
                                  {m.name}
                                </a>
                              </div>
                            </div>
                          ))
                      ) : (
                        <p className="text-sm text-gray-500 italic">No files yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>

        {/* Modal for image preview */}
        {modalOpen && selectedImage && (
          <div className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50 z-50">
            <div className="relative flex justify-center items-center max-w-[100%] max-h-[100%] overflow-hidden">
              <img
                src={selectedImage}
                alt="preview"
                className="object-contain max-w-[80%] max-h-[80%] cursor-pointer rounded-lg shadow-2xl"
                onClick={() => downloadImage(selectedImage, 'image')}
              />
            </div>
            <button
              onClick={closeModal}
              className="absolute top-2 right-2 text-white text-xl font-bold bg-red-600 rounded-full w-8 h-8 flex items-center justify-center z-50"
            >
              ✕
            </button>
          </div>
        )}
        <Navbar></Navbar>
      </div>
    </RequireAuth>
  );
}
