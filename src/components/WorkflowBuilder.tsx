import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Play, Save, Download, Upload, Zap, Settings,
  Trash2, Copy, Grid, List, Search, Filter, X,
  Check, AlertCircle, Info, ChevronRight, Box
} from 'lucide-react';
import { WorkflowBuilderService } from '../services/workflowBuilderService';
import WORKFLOW_COMPONENT_LIBRARY, { WorkflowComponent } from '../data/workflowComponentLibrary';
import { useAuth } from '../hooks/useAuth';

interface Node {
  id: string;
  type: 'trigger' | 'action' | 'logic' | 'utility' | 'integration';
  component_id: string;
  name: string;
  position: { x: number; y: number };
  config: any;
}

interface Connection {
  from_node: string;
  to_node: string;
  from_output?: number;
  to_input?: number;
}

interface WorkflowBuilderProps {
  workflowId?: string;
  onSave?: (workflow: any) => void;
  onClose?: () => void;
}

const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ workflowId, onSave, onClose }) => {
  const { userId } = useAuth();
  const [nodes, setNodes] = useState<Node[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [workflowName, setWorkflowName] = useState('New Workflow');
  const [workflowDescription, setWorkflowDescription] = useState('');
  const [showComponentLibrary, setShowComponentLibrary] = useState(false);
  const [componentFilter, setComponentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedNode, setDraggedNode] = useState<Node | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const workflowService = new WorkflowBuilderService({
    user_id: userId,
    agency_id: userId // Using userId as teamId for now - can be extended later
  });

  // Get all components
  const allComponents = [
    ...WORKFLOW_COMPONENT_LIBRARY.triggers,
    ...WORKFLOW_COMPONENT_LIBRARY.actions,
    ...WORKFLOW_COMPONENT_LIBRARY.logic,
    ...WORKFLOW_COMPONENT_LIBRARY.utilities,
    ...WORKFLOW_COMPONENT_LIBRARY.integrations
  ];

  // Filter components
  const filteredComponents = allComponents.filter(component => {
    const matchesFilter = componentFilter === 'all' || component.type === componentFilter;
    const matchesSearch = searchQuery === '' ||
      component.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      component.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Add node to canvas
  const addNode = (component: WorkflowComponent, position?: { x: number; y: number }) => {
    const newNode: Node = {
      id: `node-${Date.now()}`,
      type: component.type,
      component_id: component.id,
      name: component.name,
      position: position || { x: 100, y: 100 },
      config: {}
    };

    setNodes([...nodes, newNode]);
    setSelectedNode(newNode);
    setShowComponentLibrary(false);
  };

  // Update node position
  const updateNodePosition = (nodeId: string, position: { x: number; y: number }) => {
    setNodes(nodes.map(node =>
      node.id === nodeId ? { ...node, position } : node
    ));
  };

  // Delete node
  const deleteNode = (nodeId: string) => {
    setNodes(nodes.filter(n => n.id !== nodeId));
    setConnections(connections.filter(c => c.from_node !== nodeId && c.to_node !== nodeId));
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
  };

  // Duplicate node
  const duplicateNode = (node: Node) => {
    const newNode: Node = {
      ...node,
      id: `node-${Date.now()}`,
      position: { x: node.position.x + 50, y: node.position.y + 50 }
    };
    setNodes([...nodes, newNode]);
  };

  // Add connection
  const addConnection = (from: string, to: string) => {
    const exists = connections.some(c => c.from_node === from && c.to_node === to);
    if (!exists) {
      setConnections([...connections, { from_node: from, to_node: to }]);
    }
  };

  // Delete connection
  const deleteConnection = (from: string, to: string) => {
    setConnections(connections.filter(c => !(c.from_node === from && c.to_node === to)));
  };

  // Validate workflow
  const validateWorkflow = () => {
    const validation = workflowService.validateWorkflow({
      name: workflowName,
      nodes,
      connections
    });

    setValidationErrors(validation.errors);
    return validation.valid;
  };

  // Save workflow
  const handleSave = async () => {
    if (!validateWorkflow()) {
      return;
    }

    const workflow = {
      name: workflowName,
      description: workflowDescription,
      nodes,
      connections,
      category: 'custom'
    };

    try {
      await workflowService.saveWorkflow(workflow);
      if (onSave) {
        onSave(workflow);
      }
    } catch (error) {
      console.error('Error saving workflow:', error);
    }
  };

  // Export workflow
  const handleExport = () => {
    const n8nWorkflow = workflowService.exportToN8n({
      name: workflowName,
      nodes,
      connections
    });

    const blob = new Blob([JSON.stringify(n8nWorkflow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workflowName.replace(/\s+/g, '_')}.json`;
    a.click();
  };

  // Import workflow
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const n8nWorkflow = JSON.parse(e.target?.result as string);
        const imported = workflowService.importFromN8n(n8nWorkflow);

        setWorkflowName(imported.name);
        setWorkflowDescription(imported.description || '');
        setNodes(imported.nodes);
        setConnections(imported.connections);
      } catch (error) {
        console.error('Error importing workflow:', error);
      }
    };
    reader.readAsText(file);
  };

  // Get node color
  const getNodeColor = (type: string) => {
    const colors = {
      trigger: 'bg-blue-500',
      action: 'bg-green-500',
      logic: 'bg-purple-500',
      utility: 'bg-yellow-500',
      integration: 'bg-pink-500'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-500';
  };

  // Get node icon
  const getNodeIcon = (type: string) => {
    const icons = {
      trigger: Zap,
      action: Play,
      logic: Grid,
      utility: Settings,
      integration: Box
    };
    const Icon = icons[type as keyof typeof icons] || Box;
    return Icon;
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex">
      {/* Main Canvas */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-gray-800 border-b border-gray-700 p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 max-w-md">
              <input
                type="text"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Workflow Name"
              />
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowComponentLibrary(!showComponentLibrary)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Component</span>
              </button>

              <button
                onClick={validateWorkflow}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Check className="w-4 h-4" />
                <span>Validate</span>
              </button>

              <button
                onClick={handleSave}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Save</span>
              </button>

              <button
                onClick={handleExport}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                title="Export to n8n"
              >
                <Download className="w-4 h-4" />
              </button>

              <label className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors cursor-pointer">
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>

              {onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="mt-3 p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-300 font-medium mb-1">Validation Errors:</p>
                  <ul className="text-red-300 text-sm space-y-1">
                    {validationErrors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Canvas */}
        <div
          ref={canvasRef}
          className="flex-1 bg-gray-900 relative overflow-auto"
          style={{
            backgroundImage: 'radial-gradient(circle, #374151 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        >
          {/* Nodes */}
          {nodes.map((node) => {
            const Icon = getNodeIcon(node.type);
            return (
              <motion.div
                key={node.id}
                drag
                dragMomentum={false}
                onDragEnd={(e, info) => {
                  updateNodePosition(node.id, {
                    x: node.position.x + info.offset.x,
                    y: node.position.y + info.offset.y
                  });
                }}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                style={{
                  position: 'absolute',
                  left: node.position.x,
                  top: node.position.y
                }}
                className={`w-48 p-4 rounded-lg glass-effect border-2 ${
                  selectedNode?.id === node.id ? 'border-purple-500' : 'border-gray-600'
                } cursor-move`}
                onClick={() => setSelectedNode(node)}
              >
                <div className="flex items-center space-x-2 mb-2">
                  <div className={`p-2 rounded ${getNodeColor(node.type)}`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-white truncate">{node.name}</h4>
                    <p className="text-xs text-gray-400 capitalize">{node.type}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateNode(node);
                    }}
                    className="p-1 text-gray-400 hover:text-blue-400 transition-colors"
                    title="Duplicate"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNode(node.id);
                    }}
                    className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Connection Points */}
                <div className="absolute -left-2 top-1/2 w-4 h-4 bg-purple-500 rounded-full border-2 border-white" />
                <div className="absolute -right-2 top-1/2 w-4 h-4 bg-purple-500 rounded-full border-2 border-white" />
              </motion.div>
            );
          })}

          {/* Empty State */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Box className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-400 mb-2">Start Building Your Workflow</h3>
                <p className="text-gray-500 mb-6">Add components from the library to get started</p>
                <button
                  onClick={() => setShowComponentLibrary(true)}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Open Component Library
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Component Library Sidebar */}
      <AnimatePresence>
        {showComponentLibrary && (
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            className="w-96 bg-gray-800 border-l border-gray-700 flex flex-col"
          >
            <div className="p-4 border-b border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Component Library</h3>
                <button
                  onClick={() => setShowComponentLibrary(false)}
                  className="text-gray-400 hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search components..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {['all', 'trigger', 'action', 'logic', 'utility', 'integration'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setComponentFilter(filter)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                      componentFilter === filter
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredComponents.map((component) => {
                const Icon = getNodeIcon(component.type);
                return (
                  <motion.div
                    key={component.id}
                    whileHover={{ scale: 1.02 }}
                    className="p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors group"
                    onClick={() => addNode(component)}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded ${getNodeColor(component.type)} flex-shrink-0`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-white mb-1">{component.name}</h4>
                        <p className="text-xs text-gray-400 line-clamp-2">{component.description}</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="text-xs text-gray-500 capitalize">{component.type}</span>
                          <span className="text-xs text-gray-500">•</span>
                          <span className="text-xs text-gray-500">{component.category}</span>
                        </div>
                      </div>
                      <Plus className="w-4 h-4 text-gray-400 group-hover:text-purple-400 flex-shrink-0" />
                    </div>
                  </motion.div>
                );
              })}

              {filteredComponents.length === 0 && (
                <div className="text-center py-12">
                  <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">No components found</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Node Configuration Panel */}
      {selectedNode && (
        <motion.div
          initial={{ x: -400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="w-96 bg-gray-800 border-r border-gray-700 flex flex-col"
        >
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Node Configuration</h3>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-gray-400 hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Node Name</label>
                <input
                  type="text"
                  value={selectedNode.name}
                  onChange={(e) => {
                    setNodes(nodes.map(n =>
                      n.id === selectedNode.id ? { ...n, name: e.target.value } : n
                    ));
                    setSelectedNode({ ...selectedNode, name: e.target.value });
                  }}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                <div className="px-3 py-2 bg-gray-700 text-gray-300 rounded-lg capitalize">
                  {selectedNode.type}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Component</label>
                <div className="px-3 py-2 bg-gray-700 text-gray-300 rounded-lg">
                  {selectedNode.component_id}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-700">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Configuration</h4>
                <div className="text-xs text-gray-500">
                  Component-specific configuration options would appear here based on the selected component.
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default WorkflowBuilder;
