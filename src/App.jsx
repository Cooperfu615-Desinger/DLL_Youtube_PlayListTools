import React, { useState, useCallback } from 'react';
import { Upload, Music, Copy, Trash2, RefreshCw, FileAudio, Clock, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [files, setFiles] = useState([]);
  const [playlistOutput, setPlaylistOutput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // 格式化時間 (秒 -> MM:SS 或 HH:MM:SS)
  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const formatM = m.toString().padStart(2, '0');
    const formatS = s.toString().padStart(2, '0');

    if (h > 0) {
      const formatH = h.toString().padStart(2, '0');
      return `${formatH}:${formatM}:${formatS}`;
    }
    return `${formatM}:${formatS}`;
  };

  // 取得音訊檔案長度
  const getAudioDuration = (file) => {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const audio = new Audio(objectUrl);

      audio.addEventListener('loadedmetadata', () => {
        const duration = audio.duration;
        URL.revokeObjectURL(objectUrl);
        resolve(duration);
      });

      audio.addEventListener('error', () => {
        URL.revokeObjectURL(objectUrl);
        resolve(0); // 讀取失敗預設為 0
      });
    });
  };

  // 處理檔案上傳
  const handleFiles = async (uploadedFiles) => {
    setIsProcessing(true);
    const validFiles = Array.from(uploadedFiles).filter(file => file.type.startsWith('audio/') || file.name.toLowerCase().endsWith('.mp3'));

    const newFilesData = [];

    for (const file of validFiles) {
      const duration = await getAudioDuration(file);
      newFilesData.push({
        fileObj: file,
        name: file.name,
        duration: duration,
        id: Math.random().toString(36).substr(2, 9)
      });
    }

    setFiles(prev => {
      // 合併新舊檔案並根據檔名排序
      const allFiles = [...prev, ...newFilesData];
      return sortFilesByName(allFiles);
    });

    setIsProcessing(false);
  };

  // 自然排序 (Natural Sort): 讓 "2.mp3" 排在 "10.mp3" 前面
  const sortFilesByName = (fileList) => {
    return fileList.sort((a, b) => {
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
  };

  // 生成播放清單文字
  const generatePlaylist = useCallback(() => {
    let currentTime = 0;
    let output = '';

    // 確保生成前再次排序 (以防萬一)
    const sortedFiles = sortFilesByName([...files]);

    output = sortedFiles.map((file, index) => {
      const startTime = formatTime(currentTime);
      // 移除副檔名 .mp3
      const cleanName = file.name.replace(/\.[^/.]+$/, "");

      // 直接使用檔名，不加序號
      const line = `${startTime}\t${cleanName}`;

      // 累加時間
      currentTime += file.duration;
      return line;
    }).join('\n');

    setPlaylistOutput(output);
  }, [files]);

  // 當檔案列表變動時，自動重新生成清單
  React.useEffect(() => {
    if (files.length > 0) {
      generatePlaylist();
    } else {
      setPlaylistOutput('');
    }
  }, [files, generatePlaylist]);

  // 拖放處理
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const clearFiles = () => {
    setFiles([]);
    setPlaylistOutput('');
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(playlistOutput);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
            <Music className="w-8 h-8 text-indigo-400" />
            MP3 播放清單生成器
          </h1>
          <p className="text-slate-400">
            拖放 MP3 檔案，自動按檔名排序並計算累計時間
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Left Column: Upload & List */}
          <div className="space-y-4">
            {/* Drop Zone */}
            <form
              onDragEnter={handleDrag}
              onSubmit={(e) => e.preventDefault()}
              className="relative"
            >
              <input
                type="file"
                multiple
                accept="audio/*"
                className="hidden"
                id="file-upload"
                onChange={handleChange}
              />
              <label
                htmlFor="file-upload"
                className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 
                  ${dragActive
                    ? 'border-indigo-400 bg-indigo-500/10'
                    : 'border-slate-600 bg-slate-800 hover:bg-slate-750 hover:border-slate-500'}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {isProcessing ? (
                    <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mb-3" />
                  ) : (
                    <Upload className={`w-10 h-10 mb-3 ${dragActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  )}
                  <p className="mb-2 text-sm text-slate-300">
                    <span className="font-semibold">點擊上傳</span> 或將 MP3 拖曳至此
                  </p>
                  <p className="text-xs text-slate-500">支援一次多個檔案</p>
                </div>
              </label>
            </form>

            {/* File List */}
            <div className="bg-slate-800 rounded-xl p-4 shadow-lg border border-slate-700">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <FileAudio className="w-5 h-5 text-indigo-400" />
                  檔案列表 ({files.length})
                </h2>
                {files.length > 0 && (
                  <button
                    onClick={clearFiles}
                    className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" /> 清除全部
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {files.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm italic">
                    尚未加入任何檔案...
                  </div>
                ) : (
                  files.map((file, index) => (
                    <div key={file.id} className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center text-sm group hover:bg-slate-700 transition-colors">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span className="text-indigo-400 font-mono text-xs w-6 flex-shrink-0">
                          {(index + 1).toString().padStart(2, '0')}
                        </span>
                        <span className="truncate text-slate-200" title={file.name}>
                          {file.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-mono flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatTime(file.duration)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Result Output */}
          <div className="space-y-4">
            <div className="bg-slate-800 rounded-xl p-4 shadow-lg border border-slate-700 h-full flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-white">生成的播放清單</h2>
                <button
                  onClick={copyToClipboard}
                  disabled={!playlistOutput}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    ${!playlistOutput
                      ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      : copySuccess
                        ? 'bg-green-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-900/20'}`}
                >
                  {copySuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> 已複製
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> 複製內容
                    </>
                  )}
                </button>
              </div>

              <textarea
                value={playlistOutput}
                readOnly
                placeholder="播放清單將顯示於此 (時間軸 + 檔名)..."
                className="w-full flex-grow min-h-[400px] bg-slate-900 text-slate-300 font-mono text-sm p-4 rounded-lg border border-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
              />

              <div className="mt-3 text-xs text-slate-500 text-center">
                * 格式: [開始時間] [檔名] (時間自動累加)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
