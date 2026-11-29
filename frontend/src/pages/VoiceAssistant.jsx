import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Sparkles, 
  Volume2, 
  CheckCircle2, 
  AlertCircle, 
  Edit3, 
  Send, 
  RefreshCw, 
  Languages, 
  ArrowRight,
  Package,
  Layers,
  HelpCircle,
  TrendingUp,
  Receipt
} from 'lucide-react';
import { 
  isSpeechRecognitionSupported, 
  SpeechHandler, 
  speakConfirmation 
} from '../services/speech';
import { processVoiceText, createSale, createExpense } from '../services/api';

export default function VoiceAssistant({ onTransactionSaved }) {
  // Voice recognition states
  const [isSupported, setIsSupported] = useState(true);
  const [language, setLanguage] = useState('hi-IN'); // 'hi-IN' or 'en-IN'
  const [recordingState, setRecordingState] = useState('idle'); // 'idle' | 'listening' | 'processing'
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Manual input fallback state
  const [manualText, setManualText] = useState('');

  // Structured extraction state
  const [parsedData, setParsedData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedFields, setEditedFields] = useState({
    product_name: '',
    quantity: 1,
    unit: 'kg',
    amount: 0,
    category: '',
    type: 'sale'
  });

  // Action states
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(null);

  const speechHandlerRef = useRef(null);

  useEffect(() => {
    const supported = isSpeechRecognitionSupported();
    setIsSupported(supported);

    if (supported) {
      speechHandlerRef.current = new SpeechHandler({
        language: language,
        onStateChange: (st) => {
          setRecordingState(st);
          if (st === 'listening') {
            setErrorMessage('');
            setSaveSuccess(null);
          }
        },
        onResult: ({ final, interim }) => {
          if (interim) setInterimTranscript(interim);
          if (final) {
            setTranscript(final);
            setInterimTranscript('');
            handleProcessText(final);
          }
        },
        onError: (msg) => {
          setErrorMessage(msg);
          setRecordingState('idle');
        }
      });
    }

    return () => {
      if (speechHandlerRef.current) {
        speechHandlerRef.current.stop();
      }
    };
  }, []);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (speechHandlerRef.current) {
      speechHandlerRef.current.setLanguage(newLang);
    }
  };

  const toggleRecording = () => {
    if (!isSupported) {
      setErrorMessage('Speech recognition is not available in this browser. Please use Google Chrome or type in the box below.');
      return;
    }

    if (recordingState === 'listening') {
      speechHandlerRef.current?.stop();
    } else {
      setTranscript('');
      setInterimTranscript('');
      setParsedData(null);
      setErrorMessage('');
      setSaveSuccess(null);
      speechHandlerRef.current?.start();
    }
  };

  const handleProcessText = async (textToProcess) => {
    if (!textToProcess || !textToProcess.trim()) return;

    setRecordingState('processing');
    setErrorMessage('');
    setSaveSuccess(null);

    try {
      const response = await processVoiceText(textToProcess);
      if (response && response.success && response.parsed) {
        const p = response.parsed;
        setParsedData(p);
        setEditedFields({
          product_name: p.product_name || '',
          quantity: p.quantity || 1,
          unit: p.unit || 'kg',
          amount: p.amount || 0,
          category: p.category || (p.type === 'sale' ? 'General' : 'General Expenses'),
          type: p.type || 'sale'
        });
      } else {
        setErrorMessage(response.error || 'Could not understand the transaction. Please try speaking again.');
      }
    } catch (err) {
      setErrorMessage('Failed to connect to processing server. Please check backend connection.');
    } finally {
      setRecordingState('idle');
    }
  };

  const handleConfirmAndSave = async () => {
    if (!parsedData) return;

    setIsSaving(true);
    setErrorMessage('');

    try {
      let result;
      if (editedFields.type === 'sale') {
        result = await createSale({
          product_name: editedFields.product_name,
          quantity: parseFloat(editedFields.quantity),
          unit: editedFields.unit,
          amount: parseFloat(editedFields.amount),
          source: 'voice',
          notes: `Spoken: "${transcript || manualText}"`
        });
      } else {
        result = await createExpense({
          category: editedFields.category,
          amount: parseFloat(editedFields.amount),
          description: editedFields.product_name || `Spoken expense: ${transcript || manualText}`,
          source: 'voice'
        });
      }

      if (result && result.success) {
        // Speak voice confirmation
        const confirmationSpeech = editedFields.type === 'sale'
          ? `Haanji! ${editedFields.quantity} ${editedFields.unit} ${editedFields.product_name}, ${Math.round(editedFields.amount)} rupaye mein safaltapoorvak darj kar li gayi hai.`
          : `${editedFields.category} ka ${Math.round(editedFields.amount)} rupaye ka kharcha darj ho gaya hai.`;

        speakConfirmation(confirmationSpeech, language);

        setSaveSuccess({
          message: result.message,
          remainingStock: result.remaining_stock,
          spokenResponse: confirmationSpeech
        });

        // Trigger parent state update
        if (onTransactionSaved) {
          onTransactionSaved();
        }

        // Reset parsed data after a brief delay
        setTimeout(() => {
          setParsedData(null);
          setIsEditing(false);
          setTranscript('');
          setManualText('');
        }, 1500);
      } else {
        setErrorMessage(result.error || 'Failed to save transaction.');
      }
    } catch (err) {
      setErrorMessage('Server connection error while saving transaction.');
    } finally {
      setIsSaving(false);
    }
  };

  // Sample quick test scenarios for hackathon evaluation
  const demoScenarios = [
    {
      label: 'Main Demo: 5 kilo Chawal (₹850)',
      text: 'Aaj 5 kilo chawal 850 rupaye mein becha.',
      badge: 'Official Hackathon Test'
    },
    {
      label: 'Parle-G Biscuit Sale',
      text: '10 packet biscuit 100 rupaye me becha',
      badge: 'Packaged Goods'
    },
    {
      label: 'Atta Sale in English/Hinglish',
      text: 'Sold 2 kg atta for 90 rupees',
      badge: 'English'
    },
    {
      label: 'Bijli Bill Expense',
      text: 'dukan ka bijli bill 1200 rupaye diya',
      badge: 'Expense'
    },
    {
      label: 'Chai & Snacks Expense',
      text: 'chai aur nasta 150 rupaye kharcha',
      badge: 'Overhead'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Voice Assistant Core Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm relative overflow-hidden">
        {/* Top Controls: Language Selector & Mode Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Languages className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">Spoken Language</p>
              <p className="text-[11px] text-slate-500">Choose dialect for browser recognition</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => handleLanguageChange('hi-IN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                language === 'hi-IN'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिन्दी (Hindi / Hinglish)
            </button>
            <button
              onClick={() => handleLanguageChange('en-IN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                language === 'en-IN'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English (Indian)
            </button>
          </div>
        </div>

        {/* Big Central Microphone Area */}
        <div className="py-8 flex flex-col items-center justify-center text-center">
          {/* Animated Microphone Button */}
          <div className="relative my-4">
            {recordingState === 'listening' && (
              <div className="absolute inset-0 rounded-full bg-emerald-500/20 mic-active"></div>
            )}
            <button
              onClick={toggleRecording}
              disabled={recordingState === 'processing'}
              className={`relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center text-white font-bold transition-all shadow-xl ${
                recordingState === 'listening'
                  ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/40 scale-105'
                  : recordingState === 'processing'
                  ? 'bg-amber-500 shadow-amber-500/40 animate-pulse'
                  : 'bg-gradient-to-tr from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-emerald-600/30 hover:scale-105 active:scale-95'
              }`}
            >
              {recordingState === 'listening' ? (
                <>
                  <MicOff className="w-10 h-10 mb-1" />
                  <span className="text-[11px] font-semibold tracking-wider uppercase">Listening...</span>
                </>
              ) : recordingState === 'processing' ? (
                <>
                  <RefreshCw className="w-10 h-10 mb-1 animate-spin" />
                  <span className="text-[11px] font-semibold tracking-wider uppercase">Parsing...</span>
                </>
              ) : (
                <>
                  <Mic className="w-10 h-10 mb-1" />
                  <span className="text-[11px] font-semibold tracking-wider uppercase">Tap to Speak</span>
                </>
              )}
            </button>
          </div>

          {/* Real-time sound wave bars when recording */}
          {recordingState === 'listening' && (
            <div className="flex items-center space-x-1.5 h-8 my-2">
              <span className="w-1 bg-emerald-500 rounded-full wave-animate-1"></span>
              <span className="w-1 bg-emerald-500 rounded-full wave-animate-2"></span>
              <span className="w-1 bg-emerald-600 rounded-full wave-animate-3"></span>
              <span className="w-1 bg-emerald-500 rounded-full wave-animate-4"></span>
              <span className="w-1 bg-emerald-500 rounded-full wave-animate-5"></span>
            </div>
          )}

          {/* Spoken Transcript Preview */}
          <div className="mt-3 max-w-lg">
            {recordingState === 'listening' && (
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider animate-pulse">
                Aapki aawaz sun rahe hain... (Listening)
              </p>
            )}

            {interimTranscript && (
              <p className="mt-2 text-base text-slate-400 italic">
                "{interimTranscript}"
              </p>
            )}

            {transcript && (
              <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Recognized Speech
                </span>
                <p className="text-sm font-semibold text-slate-800">
                  "{transcript}"
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Error / Warning Alert */}
        {errorMessage && (
          <div className="my-4 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-3 text-rose-800 text-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{errorMessage}</p>
              <p className="text-rose-600 mt-0.5">You can still type the transaction below or click one of the quick test scenarios.</p>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {saveSuccess && (
          <div className="my-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3 text-emerald-900 text-xs animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-emerald-800">{saveSuccess.message}</p>
              {saveSuccess.remainingStock !== undefined && saveSuccess.remainingStock !== null && (
                <p className="text-emerald-700">Updated remaining inventory stock: <span className="font-bold">{saveSuccess.remainingStock} {editedFields.unit}</span></p>
              )}
              <div className="flex items-center space-x-1.5 text-emerald-600 pt-1">
                <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span className="italic">Voice confirmed: "{saveSuccess.spokenResponse}"</span>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Screen / Card (Requirements #2 & #3.B) */}
        {parsedData && !saveSuccess && (
          <div className="my-6 p-6 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-white to-slate-50 border-2 border-emerald-500/40 shadow-md">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-100">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  {editedFields.type === 'sale' ? <Receipt className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Step 2: Confirm Transaction Details
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Check extracted values below. Tap 'Edit' if you wish to adjust anything before saving.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center space-x-1 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                <span>{isEditing ? 'Done Editing' : 'Edit Values'}</span>
              </button>
            </div>

            {/* Extracted Fields Form / Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4">
              {/* Product / Description */}
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  {editedFields.type === 'sale' ? 'Product Name' : 'Expense Category'}
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedFields.product_name}
                    onChange={(e) => setEditedFields({ ...editedFields, product_name: e.target.value })}
                    className="w-full text-xs font-semibold p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                ) : (
                  <p className="text-sm font-bold text-slate-800 truncate">
                    {editedFields.product_name || (editedFields.type === 'expense' ? editedFields.category : 'Kirana Item')}
                  </p>
                )}
                {parsedData.inventory_match && (
                  <span className="inline-flex items-center text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded mt-1">
                    <Package className="w-3 h-3 mr-1" />
                    In stock: {parsedData.inventory_match.available_stock} {parsedData.inventory_match.unit}
                  </span>
                )}
              </div>

              {/* Quantity */}
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Quantity & Unit
                </label>
                {isEditing ? (
                  <div className="flex space-x-1">
                    <input
                      type="number"
                      step="any"
                      value={editedFields.quantity}
                      onChange={(e) => setEditedFields({ ...editedFields, quantity: e.target.value })}
                      className="w-2/3 text-xs font-semibold p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                    <select
                      value={editedFields.unit}
                      onChange={(e) => setEditedFields({ ...editedFields, unit: e.target.value })}
                      className="w-1/3 text-xs p-1 border border-slate-300 rounded"
                    >
                      <option value="kg">kg</option>
                      <option value="g">g</option>
                      <option value="L">L</option>
                      <option value="packet">packet</option>
                      <option value="piece">piece</option>
                      <option value="dozen">dozen</option>
                    </select>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-800">
                    {editedFields.quantity} {editedFields.unit}
                  </p>
                )}
                <span className="text-[10px] text-slate-400">Extracted unit</span>
              </div>

              {/* Total Amount */}
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Total Amount (₹)
                </label>
                {isEditing ? (
                  <input
                    type="number"
                    step="any"
                    value={editedFields.amount}
                    onChange={(e) => setEditedFields({ ...editedFields, amount: e.target.value })}
                    className="w-full text-xs font-semibold p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                ) : (
                  <p className="text-base font-extrabold text-emerald-700">
                    ₹{editedFields.amount}
                  </p>
                )}
                <span className="text-[10px] text-slate-400">Total sale value</span>
              </div>

              {/* Transaction Type */}
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Transaction Type
                </label>
                {isEditing ? (
                  <select
                    value={editedFields.type}
                    onChange={(e) => setEditedFields({ ...editedFields, type: e.target.value })}
                    className="w-full text-xs p-1.5 border border-slate-300 rounded"
                  >
                    <option value="sale">Sale (बिक्री)</option>
                    <option value="expense">Expense (खर्चा)</option>
                  </select>
                ) : (
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${
                    editedFields.type === 'sale' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {editedFields.type === 'sale' ? 'Sale (बिक्री)' : 'Expense (खर्चा)'}
                  </span>
                )}
                <span className="text-[10px] text-slate-400 block mt-1">Parser: {parsedData.parser_used}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-emerald-100">
              <button
                onClick={() => setParsedData(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAndSave}
                disabled={isSaving}
                className="flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm shadow-emerald-600/30 transition-all hover:shadow-md"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Transaction...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Save Transaction (सुरक्षित करें)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Manual Text Entry Fallback */}
        <div className="pt-6 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Manual Voice Text Entry (Fallback if Mic is unavailable)
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              placeholder="e.g. Aaj 5 kilo chawal 850 rupaye mein becha."
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleProcessText(manualText)}
              className="flex-1 px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            <button
              onClick={() => handleProcessText(manualText)}
              disabled={!manualText.trim() || recordingState === 'processing'}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <span>Process</span>
              <Send className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Evaluation Test Scenarios (Special Hackathon Feature) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              1-Click Demo Evaluation Scenarios
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">Click any card to test instant voice parsing</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {demoScenarios.map((demo, idx) => (
            <button
              key={idx}
              onClick={() => {
                setManualText(demo.text);
                setTranscript(demo.text);
                handleProcessText(demo.text);
              }}
              className="p-3 text-left rounded-xl border border-slate-200/80 hover:border-emerald-500 hover:bg-emerald-50/30 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 group-hover:bg-emerald-100 group-hover:text-emerald-800 text-slate-600">
                    {demo.badge}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 transition-colors" />
                </div>
                <p className="text-xs font-bold text-slate-800 group-hover:text-emerald-900">
                  {demo.label}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 italic font-serif">
                  "{demo.text}"
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
