import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import { useAuth } from '../../contexts/AuthContext';
import { documentsApi } from '../../api/endpoints';
import {
  Upload,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Scan,
  Eye,
  Trash2,
  AlertTriangle,
  ExternalLink,
  Download,
  X,
} from 'lucide-react';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

function extractItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export default function PatientDocuments() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const patientId = user?.patient?.id;
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>('application/pdf');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadDocs = async () => {
    if (!patientId) {
      setError(t('errors.sectionTitle'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await documentsApi.list(patientId);
      setDocuments(extractItems(res.data));
    } catch {
      setError(t('pages.documents.loadingError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [patientId, reloadKey, t]);

  const closePreview = () => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewBlobUrl(null);
    setPreviewDoc(null);
  };

  const pollDocument = (id: string, clearUploading = true) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await documentsApi.get(id);
        const updated = res.data;
        setDocuments((prev) => prev.map((doc) => (doc.id === id ? { ...doc, ...updated } : doc)));
        if (updated.ocrStatus !== 'processing') {
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
          if (clearUploading) setUploading(false);
          if (updated.ocrStatus === 'complete') {
            toast.success(`OCR completed for ${updated.fileName}`);
          }
        }
      } catch {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        if (clearUploading) setUploading(false);
        setError(t('pages.documents.ocrError'));
      }
    }, 1500);
  };

  const handleUpload = async (file: File) => {
    if (!patientId) {
      setError(t('errors.sectionTitle'));
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await documentsApi.upload(patientId, formData);
      setDocuments((prev) => [res.data, ...prev]);
      toast.success(`Uploaded ${file.name} — running OCR...`);
      pollDocument(res.data.id);
    } catch {
      setError(t('pages.documents.uploadError'));
      toast.error('Upload failed. Ensure file is PDF, PNG, or JPG under 10MB.');
      setUploading(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleView = async (doc: any) => {
    setError('');
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewBlobUrl(null);
    setPreviewDoc(doc);
    setLoadingPreview(true);
    try {
      const [metaRes, fileRes] = await Promise.all([
        documentsApi.get(doc.id),
        documentsApi.getFile(doc.id),
      ]);
      const updated = metaRes.data;
      setDocuments((prev) => prev.map((item) => (item.id === doc.id ? { ...item, ...updated } : item)));
      setPreviewDoc({ ...doc, ...updated });

      const rawType = fileRes.headers?.['content-type'];
      const mime = typeof rawType === 'string' && rawType ? rawType.split(';')[0] : updated.mimeType || 'application/pdf';
      const blob = new Blob([fileRes.data], { type: mime });
      setPreviewMime(mime);
      setPreviewBlobUrl(URL.createObjectURL(blob));
    } catch {
      setError(t('pages.documents.loadingError'));
      toast.error('Unable to load document preview.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleOpenNewTab = () => {
    if (!previewBlobUrl) return;
    window.open(previewBlobUrl, '_blank');
  };

  const handleDownload = () => {
    if (!previewBlobUrl || !previewDoc) return;
    const a = document.createElement('a');
    a.href = previewBlobUrl;
    a.download = previewDoc.fileName || 'document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleOcr = async (doc: any) => {
    setError('');
    setScanningId(doc.id);
    try {
      const res = await documentsApi.runOcr(doc.id);
      const updated = res.data;
      setDocuments((prev) => prev.map((item) => (item.id === doc.id ? { ...item, ...updated } : item)));
      if (previewDoc?.id === doc.id) {
        setPreviewDoc((prev: any) => (prev ? { ...prev, ...updated } : prev));
      }
      if (updated.ocrStatus === 'processing') {
        pollDocument(doc.id, false);
      } else {
        toast.success(`OCR complete (${Math.round((updated.ocrConfidence || 0.95) * 100)}% confidence)`);
      }
    } catch {
      setError(t('pages.documents.ocrError'));
      toast.error('OCR scan failed for this document.');
    } finally {
      setScanningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await documentsApi.remove(id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      if (previewDoc?.id === id) closePreview();
      toast.success('Document deleted.');
    } catch {
      setError(t('pages.documents.loadingError'));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case 'complete': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'processing': return <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <LoadingSkeleton variant="list" rows={4} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        <DashboardPageHero title={t('pages.documents.title')} subtitle={t('pages.documents.description')} />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
            <button onClick={() => setReloadKey((key) => key + 1)} className="text-xs underline">{t('common.tryAgain')}</button>
          </div>
        )}

        {/* Upload area */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
            dragOver ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white'
          } ${uploading ? 'pointer-events-none opacity-50' : 'cursor-pointer'}`}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
            }}
          />
          {uploading ? (
            <div>
              <Loader2 className="w-10 h-10 text-teal-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">{t('coverage.documents.uploading')}</p>
              <div className="w-full max-w-xs mx-auto mt-3 bg-slate-200 rounded-full h-2 overflow-hidden">
                <div className="bg-teal-600 h-full w-1/3 rounded-full animate-pulse" />
              </div>
            </div>
          ) : (
            <div>
              <Upload className="w-10 h-10 text-teal-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">
                {t('coverage.documentsExtras.drop')}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {t('coverage.documentsExtras.supported')}
              </p>
            </div>
          )}
        </div>

        {/* Document list */}
        <div className="space-y-3">
          {documents.map((doc) => {
            const isScanning = scanningId === doc.id;
            return (
              <div key={doc.id} className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-slate-900 truncate">{doc.fileName}</h3>
                      {statusIcon(isScanning ? 'processing' : doc.ocrStatus)}
                      {doc.ocrConfidence != null && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                          {Math.round(doc.ocrConfidence * 100)}% OCR
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>{doc.documentType}</span>
                      <span>{formatFileSize(doc.fileSize)}</span>
                      <span>{t('coverage.documents.uploaded', { date: new Date(doc.uploadDate).toLocaleDateString() })}</span>
                    </div>
                    {doc.tags?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {doc.tags.map((tag: string) => (
                          <span key={tag} dir="auto" className="badge-teal max-w-full truncate">{tag}</span>
                        ))}
                      </div>
                    )}
                    {doc.extractedText && (
                      <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-teal-600 font-medium mb-1">
                          <Scan className="w-3 h-3" /> {t('coverage.documentsExtras.extractedText')}
                        </div>
                        <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {doc.extractedText}
                        </p>
                      </div>
                    )}
                    {(doc.ocrStatus === 'processing' || isScanning) && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-yellow-600">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {t('coverage.documentsExtras.processing')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleView(doc)}
                      aria-label={`View ${doc.fileName}`}
                      title={t('common.view', { defaultValue: 'View PDF / Image' })}
                      className="p-2 rounded-lg hover:bg-teal-50 text-slate-500 hover:text-teal-600 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => handleOcr(doc)}
                      aria-label={`Run OCR on ${doc.fileName}`}
                      title={t('common.runOcr', { defaultValue: 'Re-run OCR Scan' })}
                      className="p-2 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-colors disabled:opacity-50"
                    >
                      {isScanning ? <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> : <Scan className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      aria-label={`Delete ${doc.fileName}`}
                      title={t('common.delete', { defaultValue: 'Delete' })}
                      className="p-2 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Document Preview Modal with embedded PDF / Image viewer */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={closePreview}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 truncate">{previewDoc.fileName}</h2>
                  <p className="text-xs text-slate-500">
                    {previewDoc.documentType} · {formatFileSize(previewDoc.fileSize || 0)} · {new Date(previewDoc.uploadDate).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close document preview"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {loadingPreview ? (
                  <div className="h-80 flex flex-col items-center justify-center gap-2 text-sm text-slate-500 bg-slate-50 rounded-xl">
                    <Loader2 className="w-7 h-7 text-teal-600 animate-spin" />
                    Loading document file...
                  </div>
                ) : previewBlobUrl ? (
                  previewMime.startsWith('image/') ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex justify-center">
                      <img src={previewBlobUrl} alt={previewDoc.fileName} className="max-h-[420px] rounded-lg object-contain" />
                    </div>
                  ) : (
                    <iframe
                      src={previewBlobUrl}
                      title={previewDoc.fileName}
                      className="w-full h-[420px] rounded-xl border border-slate-200 bg-slate-50"
                    />
                  )
                ) : null}

                {previewDoc.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {previewDoc.tags.map((tag: string) => (
                      <span key={tag} className="badge-teal">{tag}</span>
                    ))}
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 mb-2">
                    <Scan className="w-3.5 h-3.5" /> {t('coverage.documentsExtras.extractedText')}
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {previewDoc.extractedText || 'No extracted OCR text available yet.'}
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                <button
                  type="button"
                  disabled={scanningId === previewDoc.id}
                  onClick={() => handleOcr(previewDoc)}
                  className="btn-secondary text-xs !py-2 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {scanningId === previewDoc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scan className="w-3.5 h-3.5" />}
                  Re-run OCR Scan
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!previewBlobUrl}
                    onClick={handleDownload}
                    className="btn-secondary text-xs !py-2 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                  <button
                    type="button"
                    disabled={!previewBlobUrl}
                    onClick={handleOpenNewTab}
                    className="btn-primary text-xs !py-2 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open in New Tab
                  </button>
                  <button type="button" onClick={closePreview} className="btn-ghost text-xs">
                    {t('common.close')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
