import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Folder,
  FolderOpen,
  Plus,
  ChevronRight,
  MoreVertical,
  Edit,
  Trash2,
  X
} from 'lucide-react';
import { useKnowledgeBaseStore } from '../../stores/knowledgeBaseStore';
import { KnowledgeFolder } from '../../types/knowledgeBase';

interface FolderSidebarProps {
  folders: KnowledgeFolder[];
  selectedFolderId?: string;
  onSelectFolder: (folderId?: string) => void;
}

const FolderSidebar: React.FC<FolderSidebarProps> = ({
  folders,
  selectedFolderId,
  onSelectFolder
}) => {
  const { createFolder, updateFolder, deleteFolder } = useKnowledgeBaseStore();

  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolder, setEditingFolder] = useState<string | null>(null);
  const [editFolderName, setEditFolderName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);

  // Build folder tree
  const rootFolders = folders.filter(f => !f.parentId);
  const getChildFolders = (parentId: string) => folders.filter(f => f.parentId === parentId);

  const toggleExpand = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    await createFolder({ name: newFolderName.trim() });
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleUpdateFolder = async (id: string) => {
    if (!editFolderName.trim()) return;
    await updateFolder(id, { name: editFolderName.trim() });
    setEditingFolder(null);
    setEditFolderName('');
  };

  const handleDeleteFolder = async (id: string) => {
    if (confirm('Are you sure you want to delete this folder? Articles in this folder will be moved to the root.')) {
      await deleteFolder(id);
    }
    setMenuOpenFor(null);
  };

  const FolderItem = ({ folder, level = 0 }: { folder: KnowledgeFolder; level?: number }) => {
    const children = getChildFolders(folder.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedFolders.has(folder.id);
    const isSelected = selectedFolderId === folder.id;
    const isEditing = editingFolder === folder.id;

    return (
      <div>
        <div
          className={`group flex items-center gap-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
            isSelected
              ? 'bg-indigo-600/20 text-indigo-400'
              : 'text-gray-300 hover:bg-gray-700'
          }`}
          style={{ paddingLeft: `${12 + level * 16}px` }}
          onClick={() => onSelectFolder(folder.id)}
        >
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(folder.id);
              }}
              className="p-0.5"
            >
              <ChevronRight
                className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              />
            </button>
          )}

          {isExpanded ? (
            <FolderOpen className="w-4 h-4 flex-shrink-0" style={{ color: folder.color }} />
          ) : (
            <Folder className="w-4 h-4 flex-shrink-0" style={{ color: folder.color }} />
          )}

          {isEditing ? (
            <input
              type="text"
              value={editFolderName}
              onChange={(e) => setEditFolderName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleUpdateFolder(folder.id)}
              onBlur={() => setEditingFolder(null)}
              autoFocus
              className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-0.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <>
              <span className="flex-1 text-sm truncate">{folder.name}</span>
              <span className="text-xs text-gray-500">{folder.articleCount}</span>
            </>
          )}

          {/* Menu */}
          <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpenFor(menuOpenFor === folder.id ? null : folder.id);
              }}
              className="p-1 text-gray-400 hover:text-white rounded"
            >
              <MoreVertical className="w-3 h-3" />
            </button>

            {menuOpenFor === folder.id && (
              <div className="absolute right-0 top-full mt-1 w-32 bg-gray-700 rounded-lg shadow-lg border border-gray-600 py-1 z-50">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingFolder(folder.id);
                    setEditFolderName(folder.name);
                    setMenuOpenFor(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-600"
                >
                  <Edit className="w-3 h-3" />
                  Rename
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFolder(folder.id);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-gray-600"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Children */}
        <AnimatePresence>
          {isExpanded && hasChildren && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {children.map(child => (
                <FolderItem key={child.id} folder={child} level={level + 1} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-auto p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">Folders</h3>
        <button
          onClick={() => setShowNewFolder(true)}
          className="p-1 text-gray-400 hover:text-white rounded hover:bg-gray-700"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* New Folder Input */}
      <AnimatePresence>
        {showNewFolder && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-2"
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-700 rounded-lg">
              <Folder className="w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateFolder()}
                placeholder="Folder name..."
                autoFocus
                className="flex-1 bg-transparent border-none text-sm text-white placeholder-gray-500 focus:outline-none"
              />
              <button
                onClick={handleCreateFolder}
                className="p-1 text-green-400 hover:text-green-300"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setShowNewFolder(false);
                  setNewFolderName('');
                }}
                className="p-1 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Folder Tree */}
      <div className="space-y-1">
        {/* All Articles */}
        <button
          onClick={() => onSelectFolder(undefined)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
            !selectedFolderId
              ? 'bg-indigo-600/20 text-indigo-400'
              : 'text-gray-300 hover:bg-gray-700'
          }`}
        >
          <Folder className="w-4 h-4" />
          <span className="text-sm">All Articles</span>
        </button>

        {/* Root Folders */}
        {rootFolders.map(folder => (
          <FolderItem key={folder.id} folder={folder} />
        ))}
      </div>

      {folders.length === 0 && !showNewFolder && (
        <p className="text-center text-gray-500 text-sm py-4">
          No folders yet. Click + to create one.
        </p>
      )}
    </div>
  );
};

export default FolderSidebar;
