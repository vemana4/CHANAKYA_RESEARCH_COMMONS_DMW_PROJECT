import React, { useState, useRef } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { 
  X, 
  UploadCloud, 
  Camera, 
  Trash2, 
  Check, 
  RefreshCw, 
  AlertCircle, 
  Sparkles, 
  Image as ImageIcon,
  User
} from 'lucide-react';

interface ProfilePhotoEditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ACADEMIC_PRESETS = [
  { id: 'pres-1', label: 'Prof. H. S. Subramanya (Pro-VC & Dean)', url: '/official/faculty/prof-hs-subramanya.jpg' },
  { id: 'pres-2', label: 'Dr. Krishna Kurthkoti (Biosciences PI)', url: '/official/faculty/dr-krishna-kurthkoti.jpg' },
  { id: 'pres-3', label: 'Prof. Shobana Padmanabhan (Director, Academics)', url: '/official/faculty/prof-shobana-padmanabhan.jpg' },
  { id: 'pres-4', label: 'Prof. Rajendra Bandi (Dean, Management)', url: '/official/faculty/prof-rajendra-bandi.jpg' },
  { id: 'pres-5', label: 'Prof. Dileep Jatkar (Dean, Natural Sciences)', url: '/official/faculty/prof-dileep-jatkar.jpg' },
  { id: 'pres-6', label: 'Prof. Chetan Singai (Dean, Public Policy)', url: '/official/faculty/prof-chetan-singai.jpg' },
  { id: 'pres-7', label: 'Prof. Sandeep Nair (Dean, Humanities)', url: '/official/faculty/prof-sandeep-nair.jpg' },
  { id: 'pres-8', label: 'Prof. Ramakrishna Pejathaya (Director, IKS)', url: '/official/faculty/prof-ramakrishna-pejathaya.jpg' },
  { id: 'pres-9', label: 'Prof. Yashavantha Dongre (Vice-Chancellor)', url: '/official/faculty/prof-yashavantha-dongre.jpg' },
  { id: 'pres-10', label: 'Dr. Sushant T. Joshi (Registrar)', url: '/official/faculty/dr-sushant-joshi.jpg' },
  { id: 'pres-11', label: 'Dr. Shubhada Hegde (Associate Professor)', url: '/official/faculty/dr-shubhada-hegde.jpg' },
  { id: 'pres-12', label: 'Dr. Priyadarshan K. (Biophysics Fellow)', url: '/official/faculty/dr-priyadarshan-k.jpg' },
];

const INITIAL_PALETTES = [
  { name: 'Chanakya Navy', bg: '172B49', color: 'FFFFFF' },
  { name: 'Royal Gold', bg: 'B89453', color: '172B49' },
  { name: 'Emerald Scholar', bg: '047857', color: 'FFFFFF' },
  { name: 'Deep Indigo', bg: '4338CA', color: 'FFFFFF' },
  { name: 'Burgundy Crimson', bg: '881337', color: 'FFFFFF' },
];

export const ProfilePhotoEditModal: React.FC<ProfilePhotoEditModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, updateCurrentUserProfile } = useAppStore();

  const [activeTab, setActiveTab] = useState<'upload' | 'presets' | 'initials'>('upload');
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string>(currentUser?.avatar || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentAvatar = selectedPhotoUrl || currentUser?.avatar || '';

  const handleFileChange = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const file = fileList[0];

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File size exceeds the 10 MB limit.');
      return;
    }

    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    setSelectedPhotoUrl(previewUrl);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
    }
  };

  const handleResetToInitials = () => {
    const name = currentUser?.name || 'Scholar';
    const initialsUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=172B49&color=fff&size=256&bold=true`;
    setSelectedFile(null);
    setSelectedPhotoUrl(initialsUrl);
  };

  const handleSave = async () => {
    setIsUploading(true);
    setErrorMsg(null);

    try {
      let finalAvatarUrl = selectedPhotoUrl;

      // 1. If a local file was selected, upload it to the backend R2/storage endpoint
      if (selectedFile) {
        try {
          const res = await api.uploadAvatar(selectedFile);
          finalAvatarUrl = res.avatar_url;
        } catch (apiErr) {
          console.warn('[ProfilePhoto] Backend avatar upload failed, saving local preview:', apiErr);
          // Retain preview URL for local offline session
        }
      } else {
        // Preset or initials URL
        try {
          await api.updateProfile({ avatar: finalAvatarUrl });
        } catch (apiErr) {
          console.info('[ProfilePhoto] Profile sync note:', apiErr);
        }
      }

      // 2. Update client store & localStorage
      updateCurrentUserProfile({ avatar: finalAvatarUrl });

      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile photo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div 
        className="bg-white dark:bg-chanakya-dark-surface rounded-3xl border border-chanakya-border dark:border-chanakya-dark-border max-w-lg w-full p-6 sm:p-7 space-y-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-slate-800 text-chanakya-blue dark:text-chanakya-gold">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                Edit Scholar Profile Photo
              </h3>
              <p className="text-xs text-chanakya-slate">
                Personalize your verified academic identity across the commons.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="flex-1 font-medium">{errorMsg}</span>
          </div>
        )}

        {/* Live Photo Preview */}
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
          <div className="relative group shrink-0">
            <img
              src={currentAvatar}
              alt="Profile preview"
              className="w-24 h-24 rounded-full object-cover border-3 border-chanakya-gold shadow-md"
            />
            <div className="absolute inset-0 rounded-full bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="w-6 h-6 text-white drop-shadow" />
            </div>
          </div>

          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-bold text-sm text-chanakya-navy dark:text-white">
              {currentUser?.name || 'Academic Scholar'}
            </h4>
            <p className="text-xs text-chanakya-slate">
              {currentUser?.department || 'Computer Science & Engineering'} · {currentUser?.role?.toUpperCase()}
            </p>
            <p className="text-[11px] text-slate-400">
              Recommended: Square JPG, PNG, or WebP (min. 400×400 px)
            </p>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'upload'
                ? 'bg-white dark:bg-chanakya-navy text-chanakya-navy dark:text-white shadow-xs'
                : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload Photo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'presets'
                ? 'bg-white dark:bg-chanakya-navy text-chanakya-navy dark:text-white shadow-xs'
                : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Academic Presets</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('initials')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'initials'
                ? 'bg-white dark:bg-chanakya-navy text-chanakya-navy dark:text-white shadow-xs'
                : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Initials Avatar</span>
          </button>
        </div>

        {/* Tab 1: Upload from device */}
        {activeTab === 'upload' && (
          <div className="space-y-3">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 rounded-2xl border-2 border-dashed cursor-pointer transition-all text-center flex flex-col items-center justify-center gap-2 ${
                isDragging
                  ? 'border-chanakya-blue bg-blue-50/70 dark:bg-blue-950/40 ring-4 ring-blue-500/10'
                  : 'border-slate-200 dark:border-slate-700 hover:border-chanakya-blue/60 bg-slate-50/50 dark:bg-slate-800/30'
              }`}
            >
              <div className="p-3 rounded-full bg-blue-100/70 dark:bg-slate-700 text-chanakya-blue dark:text-blue-300">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-chanakya-navy dark:text-white">
                  {selectedFile ? `Selected: ${selectedFile.name}` : 'Click to select photo or drag and drop'}
                </p>
                <p className="text-[11px] text-chanakya-slate mt-0.5">
                  JPG, PNG, or WebP up to 10 MB
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-chanakya-slate pt-1">
              <span>Looking for standard avatar?</span>
              <button
                type="button"
                onClick={handleResetToInitials}
                className="text-chanakya-blue dark:text-chanakya-gold font-semibold hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3 text-rose-500" />
                <span>Reset to Default Initials</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Curated Academic Presets */}
        {activeTab === 'presets' && (
          <div className="space-y-2.5">
            <p className="text-xs text-chanakya-slate">
              Select a professional verified headshot portrait:
            </p>
            <div className="grid grid-cols-4 gap-3 max-h-52 overflow-y-auto p-1">
              {ACADEMIC_PRESETS.map((p) => {
                const isSelected = selectedPhotoUrl === p.url;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setSelectedPhotoUrl(p.url);
                    }}
                    className={`relative rounded-2xl overflow-hidden aspect-square border-2 transition-all group ${
                      isSelected
                        ? 'border-chanakya-blue ring-2 ring-chanakya-blue/40 scale-95'
                        : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-chanakya-blue/40 flex items-center justify-center">
                        <Check className="w-5 h-5 text-white stroke-[3]" />
                      </div>
                    )}
                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] py-0.5 truncate px-1 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Initials Avatar Customizer */}
        {activeTab === 'initials' && (
          <div className="space-y-3">
            <p className="text-xs text-chanakya-slate">
              Generate an academic monogram avatar matching university colors:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INITIAL_PALETTES.map((pal) => {
                const name = currentUser?.name || 'Scholar';
                const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${pal.bg}&color=${pal.color}&size=256&bold=true`;
                const isSelected = selectedPhotoUrl === avatarUrl;

                return (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setSelectedPhotoUrl(avatarUrl);
                    }}
                    className={`p-2.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 border-chanakya-blue ring-1 ring-chanakya-blue'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={avatarUrl}
                      alt={pal.name}
                      className="w-10 h-10 rounded-full border border-slate-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-chanakya-navy dark:text-white truncate">
                        {pal.name}
                      </p>
                      <p className="text-[10px] text-chanakya-slate font-mono">
                        #{pal.bg}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-chanakya-slate hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isUploading}
            onClick={handleSave}
            className="px-5 py-2 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            {isUploading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>Save Profile Photo</span>
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/jpg"
          onChange={(e) => handleFileChange(e.target.files)}
          className="hidden"
        />
      </div>
    </div>
  );
};
