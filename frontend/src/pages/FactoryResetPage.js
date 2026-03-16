import React, { useState, useRef } from 'react';
import { useAuth } from '../App';
import { toast } from 'sonner';
import { 
  AlertTriangle, 
  Trash2, 
  Download, 
  Shield, 
  RefreshCw, 
  CheckCircle2,
  XCircle,
  Database,
  Users,
  Package,
  ShoppingCart,
  FileText,
  Wallet,
  Settings,
  Building2,
  Loader2,
  Lock,
  HardDrive,
  Upload,
  Clock,
  History,
  FileJson,
  Check
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Checkbox } from '../components/ui/checkbox';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Switch } from '../components/ui/switch';

const DATA_CATEGORIES = [
  { id: 'sales', label: 'Sales & Invoices', icon: ShoppingCart, description: 'All sales transactions, invoices, and POS data', color: 'text-blue-500' },
  { id: 'purchases', label: 'Purchases', icon: FileText, description: 'Purchase invoices, orders, and supplier transactions', color: 'text-purple-500' },
  { id: 'inventory', label: 'Inventory & Stock', icon: Package, description: 'Stock levels, movements, transfers, and adjustments', color: 'text-green-500' },
  { id: 'items', label: 'Products & Variants', icon: Database, description: 'All items, variants, categories, and pricing', color: 'text-orange-500' },
  { id: 'customers', label: 'Customers', icon: Users, description: 'Customer records, loyalty points, and history', color: 'text-cyan-500' },
  { id: 'suppliers', label: 'Suppliers', icon: Building2, description: 'Supplier/vendor records and contacts', color: 'text-pink-500' },
  { id: 'employees', label: 'Employees & HR', icon: Users, description: 'Employee records, attendance, and payroll data', color: 'text-indigo-500' },
  { id: 'accounting', label: 'Accounting & Ledger', icon: Wallet, description: 'Ledger entries, vouchers, and financial records', color: 'text-amber-500' },
  { id: 'settings', label: 'Settings & Config', icon: Settings, description: 'App settings, GST config, and preferences', color: 'text-gray-500' },
];

export default function FactoryResetPage() {
  const { api, user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const fileInputRef = useRef(null);
  
  // Full Reset State
  const [showFullResetDialog, setShowFullResetDialog] = useState(false);
  const [fullResetStep, setFullResetStep] = useState(1);
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetProgress, setResetProgress] = useState(0);
  
  // Selective Reset State
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showSelectiveResetDialog, setShowSelectiveResetDialog] = useState(false);
  const [selectivePassword, setSelectivePassword] = useState('');
  const [selectiveConfirmText, setSelectiveConfirmText] = useState('');
  
  // Backup State
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  
  // Import/Restore State
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importPassword, setImportPassword] = useState('');
  const [selectedImportCategories, setSelectedImportCategories] = useState([]);

  // Check if user is superadmin
  const isSuperAdmin = user?.role === 'superadmin' || user?.email === 'superadmin@bijnisbooks.com';

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="w-16 h-16 mx-auto text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-red-600 mb-2">Access Denied</h2>
            <p className="text-muted-foreground">
              Only Super Administrators can access the Factory Reset module.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Download Backup
  const handleBackup = async () => {
    setIsBackingUp(true);
    setBackupProgress(0);
    
    try {
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const response = await api('/api/admin/backup', {
        method: 'GET',
        responseType: 'blob'
      });

      clearInterval(progressInterval);
      setBackupProgress(100);

      // Create download link
      const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bijnisbooks_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Backup downloaded successfully!');
      return true;
    } catch (err) {
      console.error('Backup error:', err);
      toast.error(err.message || 'Failed to create backup');
      return false;
    } finally {
      setIsBackingUp(false);
      setBackupProgress(0);
    }
  };

  // Auto-backup before reset
  const performAutoBackup = async () => {
    if (!autoBackupEnabled) return true;
    
    toast.info('Creating automatic backup before reset...');
    const success = await handleBackup();
    if (success) {
      toast.success('Auto-backup completed!');
    }
    return success;
  };

  // Full Factory Reset
  const handleFullReset = async () => {
    if (confirmText !== 'FACTORY RESET') {
      toast.error('Please type FACTORY RESET to confirm');
      return;
    }

    // Auto-backup before reset
    if (autoBackupEnabled) {
      const backupSuccess = await performAutoBackup();
      if (!backupSuccess) {
        toast.error('Auto-backup failed. Reset cancelled for safety.');
        return;
      }
    }

    setIsResetting(true);
    setResetProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setResetProgress(prev => Math.min(prev + 5, 95));
      }, 300);

      await api('/api/admin/factory-reset', {
        method: 'POST',
        body: JSON.stringify({ 
          password,
          confirm_text: confirmText,
          reset_type: 'full'
        })
      });

      clearInterval(progressInterval);
      setResetProgress(100);

      toast.success('Factory reset completed successfully!');
      
      setTimeout(() => {
        setShowFullResetDialog(false);
        setFullResetStep(1);
        setPassword('');
        setConfirmText('');
        setResetProgress(0);
        window.location.reload();
      }, 1500);

    } catch (err) {
      console.error('Reset error:', err);
      toast.error(err.message || 'Factory reset failed');
      setResetProgress(0);
    } finally {
      setIsResetting(false);
    }
  };

  // Selective Reset
  const handleSelectiveReset = async () => {
    if (selectedCategories.length === 0) {
      toast.error('Please select at least one category to reset');
      return;
    }

    if (selectiveConfirmText !== 'CONFIRM RESET') {
      toast.error('Please type CONFIRM RESET to proceed');
      return;
    }

    // Auto-backup before reset
    if (autoBackupEnabled) {
      const backupSuccess = await performAutoBackup();
      if (!backupSuccess) {
        toast.error('Auto-backup failed. Reset cancelled for safety.');
        return;
      }
    }

    setIsResetting(true);
    setResetProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setResetProgress(prev => Math.min(prev + 8, 95));
      }, 200);

      await api('/api/admin/selective-reset', {
        method: 'POST',
        body: JSON.stringify({
          password: selectivePassword,
          confirm_text: selectiveConfirmText,
          categories: selectedCategories
        })
      });

      clearInterval(progressInterval);
      setResetProgress(100);

      toast.success(`Successfully reset: ${selectedCategories.join(', ')}`);
      
      setTimeout(() => {
        setShowSelectiveResetDialog(false);
        setSelectedCategories([]);
        setSelectivePassword('');
        setSelectiveConfirmText('');
        setResetProgress(0);
      }, 1500);

    } catch (err) {
      console.error('Selective reset error:', err);
      toast.error(err.message || 'Selective reset failed');
      setResetProgress(0);
    } finally {
      setIsResetting(false);
    }
  };

  // Handle file selection for import
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      toast.error('Please select a valid JSON backup file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        // Validate backup structure
        if (!data.backup_date || !data.data) {
          toast.error('Invalid backup file format');
          return;
        }

        setImportFile(file);
        setImportPreview({
          backup_date: data.backup_date,
          tenant_id: data.tenant_id,
          version: data.version,
          collections: Object.keys(data.data),
          record_counts: Object.fromEntries(
            Object.entries(data.data).map(([k, v]) => [k, Array.isArray(v) ? v.length : 0])
          ),
          data: data.data
        });
        
        // Auto-select all available categories
        const availableCategories = [];
        const categoryMapping = {
          'sales': ['sales', 'sales_returns'],
          'purchases': ['purchase_invoices', 'purchase_orders', 'purchase_returns'],
          'inventory': ['inventory', 'central_stock', 'stock_movements', 'stock_transfers'],
          'items': ['items', 'variants', 'categories'],
          'customers': ['customers'],
          'suppliers': ['suppliers'],
          'employees': ['employees', 'attendance'],
          'accounting': ['ledger_entries', 'vouchers', 'accounts'],
          'settings': ['discounts', 'loyalty_programs', 'gst_settings', 'settings']
        };
        
        Object.entries(categoryMapping).forEach(([category, collections]) => {
          const hasData = collections.some(col => 
            data.data[col] && Array.isArray(data.data[col]) && data.data[col].length > 0
          );
          if (hasData) availableCategories.push(category);
        });
        
        setSelectedImportCategories(availableCategories);
        setShowImportDialog(true);
        toast.success('Backup file loaded successfully!');
      } catch (err) {
        console.error('Parse error:', err);
        toast.error('Failed to parse backup file');
      }
    };
    reader.readAsText(file);
  };

  // Handle data import/restore
  const handleImport = async () => {
    if (!importPreview || selectedImportCategories.length === 0) {
      toast.error('Please select categories to restore');
      return;
    }

    if (!importPassword) {
      toast.error('Please enter your password');
      return;
    }

    setIsImporting(true);
    setImportProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setImportProgress(prev => Math.min(prev + 5, 90));
      }, 300);

      await api('/api/admin/restore-from-file', {
        method: 'POST',
        body: JSON.stringify({
          password: importPassword,
          categories: selectedImportCategories,
          backup_data: importPreview.data
        })
      });

      clearInterval(progressInterval);
      setImportProgress(100);

      toast.success('Data restored successfully!');
      
      setTimeout(() => {
        setShowImportDialog(false);
        setImportFile(null);
        setImportPreview(null);
        setImportPassword('');
        setSelectedImportCategories([]);
        setImportProgress(0);
      }, 1500);

    } catch (err) {
      console.error('Import error:', err);
      toast.error(err.message || 'Failed to restore data');
      setImportProgress(0);
    } finally {
      setIsImporting(false);
    }
  };

  const toggleCategory = (categoryId) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const toggleImportCategory = (categoryId) => {
    setSelectedImportCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-6 p-6" data-testid="factory-reset-page">
      {/* Warning Banner */}
      <Card className="border-red-500 bg-red-50 dark:bg-red-950/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-10 h-10 text-red-500 shrink-0" />
            <div>
              <h2 className="text-xl font-bold text-red-600 dark:text-red-400">Danger Zone - Factory Reset</h2>
              <p className="text-red-600/80 dark:text-red-400/80 mt-1">
                This module allows you to permanently delete data from the system. 
                This action cannot be undone. Please create a backup before proceeding.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <HardDrive className="w-4 h-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="restore" className="flex items-center gap-2">
            <Upload className="w-4 h-4" /> Restore
          </TabsTrigger>
          <TabsTrigger value="selective" className="flex items-center gap-2">
            <Database className="w-4 h-4" /> Selective Reset
          </TabsTrigger>
          <TabsTrigger value="full" className="flex items-center gap-2">
            <Trash2 className="w-4 h-4" /> Full Reset
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Backup Card */}
            <Card className="border-green-200 dark:border-green-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <Download className="w-5 h-5" />
                  Download Backup
                </CardTitle>
                <CardDescription>
                  Create a complete backup of all your data before making any changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4">
                    <p className="text-sm text-green-700 dark:text-green-300">
                      <strong>Recommended:</strong> Always download a backup before performing any reset operation.
                      The backup includes all business data, settings, and configurations.
                    </p>
                  </div>
                  
                  {isBackingUp && (
                    <div className="space-y-2">
                      <Progress value={backupProgress} className="h-2" />
                      <p className="text-sm text-muted-foreground text-center">
                        Creating backup... {backupProgress}%
                      </p>
                    </div>
                  )}
                  
                  <Button 
                    onClick={handleBackup} 
                    disabled={isBackingUp}
                    className="w-full bg-green-600 hover:bg-green-700"
                    data-testid="backup-btn"
                  >
                    {isBackingUp ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating Backup...</>
                    ) : (
                      <><Download className="w-4 h-4 mr-2" /> Download Full Backup</>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Auto-Backup Settings Card */}
            <Card className="border-blue-200 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-600">
                  <Clock className="w-5 h-5" />
                  Auto-Backup Settings
                </CardTitle>
                <CardDescription>
                  Automatically create backups before reset operations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Shield className="w-8 h-8 text-blue-500" />
                      <div>
                        <p className="font-medium">Auto-Backup Before Reset</p>
                        <p className="text-sm text-muted-foreground">
                          Automatically download backup before any reset operation
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={autoBackupEnabled}
                      onCheckedChange={setAutoBackupEnabled}
                      data-testid="auto-backup-switch"
                    />
                  </div>
                  
                  {autoBackupEnabled && (
                    <div className="flex items-center gap-2 text-green-600 text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Auto-backup is enabled. Your data is protected!</span>
                    </div>
                  )}
                  
                  {!autoBackupEnabled && (
                    <div className="flex items-center gap-2 text-amber-600 text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Auto-backup is disabled. Manual backup recommended before reset.</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Data Categories
              </CardTitle>
              <CardDescription>
                Overview of data that can be backed up, reset, or restored
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {DATA_CATEGORIES.map(cat => (
                  <div key={cat.id} className="flex items-center gap-2 p-2 rounded-lg bg-accent/50">
                    <cat.icon className={`w-4 h-4 ${cat.color}`} />
                    <span className="text-sm">{cat.label}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* What Gets Preserved */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-500" />
                What Gets Preserved After Reset?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold flex items-center gap-2 text-green-600">
                    <CheckCircle2 className="w-4 h-4" /> Always Preserved
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                    <li>• Super Admin account</li>
                    <li>• Application license</li>
                    <li>• System configurations</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold flex items-center gap-2 text-red-600">
                    <XCircle className="w-4 h-4" /> Will Be Deleted
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                    <li>• All business transactions</li>
                    <li>• Customer & supplier data</li>
                    <li>• Inventory & stock records</li>
                    <li>• Employee records (except superadmin)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Restore Tab */}
        <TabsContent value="restore" className="space-y-6 mt-6">
          <Card className="border-blue-200 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-600">
                <Upload className="w-5 h-5" />
                Restore from Backup
              </CardTitle>
              <CardDescription>
                Upload a previously downloaded backup file to restore your data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Upload Area */}
                <div 
                  className="border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg p-8 text-center hover:border-blue-500 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="upload-area"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleFileSelect}
                    data-testid="file-input"
                  />
                  <FileJson className="w-16 h-16 mx-auto text-blue-500 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Upload Backup File</h3>
                  <p className="text-muted-foreground text-sm mb-4">
                    Click to select or drag and drop a JSON backup file
                  </p>
                  <Button variant="outline" className="pointer-events-none">
                    <Upload className="w-4 h-4 mr-2" /> Select File
                  </Button>
                </div>

                {/* Instructions */}
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-700 dark:text-blue-300 mb-2">
                    How to Restore Data:
                  </h4>
                  <ol className="text-sm text-blue-600/80 dark:text-blue-400/80 space-y-1 list-decimal ml-4">
                    <li>Upload your backup JSON file (downloaded from this app)</li>
                    <li>Review the backup contents and select categories to restore</li>
                    <li>Enter your password to confirm</li>
                    <li>Click Restore to import the data</li>
                  </ol>
                </div>

                {/* Warning */}
                <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      <strong>Warning:</strong> Restoring data will merge with existing records. 
                      Duplicate entries may be created. It's recommended to perform a selective reset 
                      before restoring to avoid conflicts.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Backups Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Restore Tips
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-accent/30 rounded-lg">
                  <Check className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Selective Restore</p>
                    <p className="text-sm text-muted-foreground">
                      You can choose which categories to restore, leaving others untouched
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-accent/30 rounded-lg">
                  <Check className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">ID Preservation</p>
                    <p className="text-sm text-muted-foreground">
                      Original record IDs are preserved to maintain data relationships
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-accent/30 rounded-lg">
                  <Check className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Password Protected</p>
                    <p className="text-sm text-muted-foreground">
                      Your superadmin password is required to restore any data
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Selective Reset Tab */}
        <TabsContent value="selective" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-amber-500" />
                Selective Data Reset
              </CardTitle>
              <CardDescription>
                Choose specific data categories to reset while keeping others intact
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {DATA_CATEGORIES.map(category => (
                    <div
                      key={category.id}
                      onClick={() => toggleCategory(category.id)}
                      className={`
                        p-4 rounded-lg border-2 cursor-pointer transition-all
                        ${selectedCategories.includes(category.id) 
                          ? 'border-red-500 bg-red-50 dark:bg-red-950/30' 
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                        }
                      `}
                      data-testid={`category-${category.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox 
                          checked={selectedCategories.includes(category.id)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <category.icon className={`w-4 h-4 ${category.color}`} />
                            <span className="font-medium">{category.label}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {category.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedCategories.length > 0 && (
                  <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 border border-amber-200">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {selectedCategories.length} categories selected for reset
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedCategories.map(id => {
                        const cat = DATA_CATEGORIES.find(c => c.id === id);
                        return (
                          <Badge key={id} variant="destructive" className="text-xs">
                            {cat?.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}

                {autoBackupEnabled && selectedCategories.length > 0 && (
                  <div className="flex items-center gap-2 text-blue-600 text-sm">
                    <Shield className="w-4 h-4" />
                    <span>Auto-backup will be created before reset</span>
                  </div>
                )}

                <Button 
                  onClick={() => setShowSelectiveResetDialog(true)}
                  disabled={selectedCategories.length === 0}
                  variant="destructive"
                  className="w-full"
                  data-testid="selective-reset-btn"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Reset Selected Data ({selectedCategories.length} categories)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Full Reset Tab */}
        <TabsContent value="full" className="space-y-6 mt-6">
          <Card className="border-red-300 dark:border-red-800">
            <CardHeader className="bg-red-50 dark:bg-red-950/30 rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-6 h-6" />
                Full Factory Reset
              </CardTitle>
              <CardDescription className="text-red-600/80">
                This will permanently delete ALL data and reset the system to its initial state
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6">
                {/* Warning List */}
                <div className="bg-red-100 dark:bg-red-950/50 rounded-lg p-4 space-y-2">
                  <h4 className="font-bold text-red-700 dark:text-red-400">This action will DELETE:</h4>
                  <ul className="text-sm text-red-600 dark:text-red-400 space-y-1 ml-4">
                    <li>• All sales, invoices, and POS transactions</li>
                    <li>• All purchase orders and invoices</li>
                    <li>• All inventory, stock levels, and movements</li>
                    <li>• All products, variants, and categories</li>
                    <li>• All customers and their history</li>
                    <li>• All suppliers and vendor records</li>
                    <li>• All employees (except superadmin)</li>
                    <li>• All accounting entries and ledgers</li>
                    <li>• All stores (except default)</li>
                    <li>• All reports and analytics data</li>
                  </ul>
                </div>

                {/* Auto-Backup Reminder */}
                {autoBackupEnabled ? (
                  <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 flex items-center gap-3">
                    <Shield className="w-8 h-8 text-blue-600" />
                    <div>
                      <p className="font-semibold text-blue-700 dark:text-blue-400">
                        Auto-backup is enabled
                      </p>
                      <p className="text-sm text-blue-600/80">
                        A backup will be automatically downloaded before the reset begins.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 flex items-center gap-3">
                    <AlertTriangle className="w-8 h-8 text-amber-600" />
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400">
                        Auto-backup is disabled!
                      </p>
                      <p className="text-sm text-amber-600/80">
                        Please download a manual backup from the Overview tab before proceeding.
                      </p>
                    </div>
                  </div>
                )}

                <Button 
                  onClick={() => setShowFullResetDialog(true)}
                  variant="destructive"
                  size="lg"
                  className="w-full bg-red-600 hover:bg-red-700"
                  data-testid="full-reset-btn"
                >
                  <Trash2 className="w-5 h-5 mr-2" />
                  Start Factory Reset
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Full Reset Confirmation Dialog */}
      <Dialog open={showFullResetDialog} onOpenChange={setShowFullResetDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-6 h-6" />
              Confirm Factory Reset
            </DialogTitle>
            <DialogDescription>
              This action is irreversible. All data will be permanently deleted.
            </DialogDescription>
          </DialogHeader>

          {isResetting ? (
            <div className="py-8 space-y-4">
              <div className="text-center">
                <Loader2 className="w-12 h-12 mx-auto text-red-500 animate-spin mb-4" />
                <p className="font-semibold">Resetting system...</p>
                <p className="text-sm text-muted-foreground">Please do not close this window</p>
              </div>
              <Progress value={resetProgress} className="h-3" />
              <p className="text-center text-sm">{resetProgress}% complete</p>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              {fullResetStep === 1 && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="password">Enter your password to confirm</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="pl-10"
                        data-testid="reset-password-input"
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={() => password && setFullResetStep(2)}
                    disabled={!password}
                    className="w-full"
                  >
                    Continue
                  </Button>
                </>
              )}

              {fullResetStep === 2 && (
                <>
                  <div className="bg-red-100 dark:bg-red-950/50 rounded-lg p-4 text-center">
                    <p className="text-red-700 dark:text-red-400 font-bold">
                      Type "FACTORY RESET" to confirm
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Input
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                      placeholder="Type FACTORY RESET"
                      className="text-center font-mono text-lg"
                      data-testid="reset-confirm-input"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => setFullResetStep(1)}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={handleFullReset}
                      disabled={confirmText !== 'FACTORY RESET'}
                      className="flex-1"
                      data-testid="confirm-reset-btn"
                    >
                      Reset Everything
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Selective Reset Confirmation Dialog */}
      <Dialog open={showSelectiveResetDialog} onOpenChange={setShowSelectiveResetDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <RefreshCw className="w-6 h-6" />
              Confirm Selective Reset
            </DialogTitle>
            <DialogDescription>
              The following data categories will be permanently deleted:
            </DialogDescription>
          </DialogHeader>

          {isResetting ? (
            <div className="py-8 space-y-4">
              <div className="text-center">
                <Loader2 className="w-12 h-12 mx-auto text-amber-500 animate-spin mb-4" />
                <p className="font-semibold">Resetting selected data...</p>
              </div>
              <Progress value={resetProgress} className="h-3" />
              <p className="text-center text-sm">{resetProgress}% complete</p>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="flex flex-wrap gap-2">
                {selectedCategories.map(id => {
                  const cat = DATA_CATEGORIES.find(c => c.id === id);
                  return (
                    <Badge key={id} variant="destructive">
                      {cat?.label}
                    </Badge>
                  );
                })}
              </div>

              <div className="space-y-2">
                <Label>Enter your password</Label>
                <Input
                  type="password"
                  value={selectivePassword}
                  onChange={(e) => setSelectivePassword(e.target.value)}
                  placeholder="Enter your password"
                  data-testid="selective-password-input"
                />
              </div>

              <div className="space-y-2">
                <Label>Type "CONFIRM RESET" to proceed</Label>
                <Input
                  value={selectiveConfirmText}
                  onChange={(e) => setSelectiveConfirmText(e.target.value.toUpperCase())}
                  placeholder="Type CONFIRM RESET"
                  className="text-center font-mono"
                  data-testid="selective-confirm-input"
                />
              </div>

              <DialogFooter className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setShowSelectiveResetDialog(false)}
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive"
                  onClick={handleSelectiveReset}
                  disabled={!selectivePassword || selectiveConfirmText !== 'CONFIRM RESET'}
                  data-testid="confirm-selective-reset-btn"
                >
                  Reset Selected Data
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Import/Restore Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-600">
              <Upload className="w-6 h-6" />
              Restore from Backup
            </DialogTitle>
            <DialogDescription>
              Review the backup contents and select what to restore
            </DialogDescription>
          </DialogHeader>

          {isImporting ? (
            <div className="py-8 space-y-4">
              <div className="text-center">
                <Loader2 className="w-12 h-12 mx-auto text-blue-500 animate-spin mb-4" />
                <p className="font-semibold">Restoring data...</p>
                <p className="text-sm text-muted-foreground">This may take a few minutes</p>
              </div>
              <Progress value={importProgress} className="h-3" />
              <p className="text-center text-sm">{importProgress}% complete</p>
            </div>
          ) : importPreview && (
            <div className="space-y-4 py-4">
              {/* Backup Info */}
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Backup Date:</span>
                    <p className="font-medium">{new Date(importPreview.backup_date).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">File Size:</span>
                    <p className="font-medium">{importFile && formatFileSize(importFile.size)}</p>
                  </div>
                </div>
              </div>

              {/* Category Selection */}
              <div>
                <Label className="text-base font-semibold mb-3 block">Select categories to restore:</Label>
                <div className="grid grid-cols-2 gap-2">
                  {DATA_CATEGORIES.map(category => {
                    const categoryMapping = {
                      'sales': ['sales', 'sales_returns'],
                      'purchases': ['purchase_invoices', 'purchase_orders', 'purchase_returns'],
                      'inventory': ['inventory', 'central_stock', 'stock_movements', 'stock_transfers'],
                      'items': ['items', 'variants', 'categories'],
                      'customers': ['customers'],
                      'suppliers': ['suppliers'],
                      'employees': ['employees', 'attendance'],
                      'accounting': ['ledger_entries', 'vouchers', 'accounts'],
                      'settings': ['discounts', 'loyalty_programs', 'gst_settings', 'settings']
                    };
                    
                    const collections = categoryMapping[category.id] || [];
                    const recordCount = collections.reduce((sum, col) => 
                      sum + (importPreview.record_counts[col] || 0), 0
                    );
                    const hasData = recordCount > 0;

                    return (
                      <div
                        key={category.id}
                        onClick={() => hasData && toggleImportCategory(category.id)}
                        className={`
                          p-3 rounded-lg border cursor-pointer transition-all
                          ${!hasData ? 'opacity-50 cursor-not-allowed' : ''}
                          ${selectedImportCategories.includes(category.id) 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                          }
                        `}
                      >
                        <div className="flex items-center gap-2">
                          <Checkbox 
                            checked={selectedImportCategories.includes(category.id)}
                            disabled={!hasData}
                          />
                          <category.icon className={`w-4 h-4 ${category.color}`} />
                          <span className="text-sm font-medium">{category.label}</span>
                          <Badge variant="secondary" className="ml-auto text-xs">
                            {recordCount} records
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label>Enter your password to confirm restore</Label>
                <Input
                  type="password"
                  value={importPassword}
                  onChange={(e) => setImportPassword(e.target.value)}
                  placeholder="Enter your password"
                  data-testid="import-password-input"
                />
              </div>

              <DialogFooter className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowImportDialog(false);
                    setImportFile(null);
                    setImportPreview(null);
                    setImportPassword('');
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleImport}
                  disabled={!importPassword || selectedImportCategories.length === 0}
                  className="bg-blue-600 hover:bg-blue-700"
                  data-testid="confirm-import-btn"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Restore {selectedImportCategories.length} Categories
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
