import React, { useState } from 'react';
import { Leaf, Send, UploadCloud, FileImage, CheckCircle, Loader, Shield, ClipboardList, TestTube, Nut, Check, Pencil, XCircle } from 'lucide-react';
import type { SoilHealthData } from '../types';

interface UserInputFormProps {
  onSubmit: (cropName: string, hasDisease: boolean, diseaseName: string, pestResistance: string, diseaseDetails: string, soilHealth: SoilHealthData) => void;
  isGenerating: boolean;
}

const SoilInput: React.FC<{icon: React.ReactNode, name: keyof SoilHealthData, placeholder: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void}> = ({icon, name, placeholder, value, onChange}) => (
    <div className="relative">
        {icon}
        <input
            type="number"
            name={name}
            id={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            step="0.1"
            className="w-full pl-10 pr-3 py-2 border border-gray-600/50 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition bg-gray-900/70 text-white placeholder-gray-500"
        />
    </div>
);

const UserInputForm: React.FC<UserInputFormProps> = ({ onSubmit, isGenerating }) => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ crop: string; disease: string } | null>(null);
  const [pestResistance, setPestResistance] = useState('');
  const [diseaseDetails, setDiseaseDetails] = useState('');
  const [soilHealth, setSoilHealth] = useState({
      ph: '',
      nitrogen: '',
      phosphorus: '',
      potassium: '',
      organicMatter: '',
  });
  const [diseaseSelection, setDiseaseSelection] = useState<'ai_suggestion' | 'manual_input' | 'healthy' | null>(null);
  const [manualDiseaseName, setManualDiseaseName] = useState('');

  const handleSoilChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const {name, value} = e.target;
      setSoilHealth(prev => ({...prev, [name]: value}));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setAnalysisResult(null); // Reset previous analysis on new image
      setPestResistance('');
      setDiseaseDetails('');
      setSoilHealth({ ph: '', nitrogen: '', phosphorus: '', potassium: '', organicMatter: '' });
      setDiseaseSelection(null);
      setManualDiseaseName('');
    }
  };
  
  const handleAnalyzeClick = async () => {
    setIsAnalyzing(true);
    setManualDiseaseName('');
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    // In a real app, you'd send the image to a server or a client-side TF.js model.
    // Here, we simulate a plausible output from the model.
    const isDiseased = Math.random() > 0.3; // 70% chance of being diseased
    const result = {
      crop: 'Tomato',
      disease: isDiseased ? 'Early Blight' : 'Healthy',
    };
    setAnalysisResult(result);
    
    if (result.disease === 'Healthy') {
        setDiseaseSelection('healthy');
    } else {
        setDiseaseSelection('ai_suggestion'); // Default to AI suggestion
    }

    setIsAnalyzing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysisResult) return;

    const soilHealthData: SoilHealthData = {
      ph: soilHealth.ph ? parseFloat(soilHealth.ph) : undefined,
      nitrogen: soilHealth.nitrogen ? parseFloat(soilHealth.nitrogen) : undefined,
      phosphorus: soilHealth.phosphorus ? parseFloat(soilHealth.phosphorus) : undefined,
      potassium: soilHealth.potassium ? parseFloat(soilHealth.potassium) : undefined,
      organicMatter: soilHealth.organicMatter ? parseFloat(soilHealth.organicMatter) : undefined,
    };
    
    let finalHasDisease = false;
    let finalDiseaseName = '';

    if (diseaseSelection === 'healthy') {
        finalHasDisease = false;
        finalDiseaseName = '';
    } else if (diseaseSelection === 'ai_suggestion') {
        finalHasDisease = true;
        finalDiseaseName = analysisResult.disease;
    } else if (diseaseSelection === 'manual_input') {
        finalHasDisease = true;
        finalDiseaseName = manualDiseaseName.trim();
    }
    
    onSubmit(analysisResult.crop, finalHasDisease, finalDiseaseName, pestResistance, diseaseDetails, soilHealthData);
  };

  const renderUploadState = () => {
    if (imagePreview) {
        return (
            <div className="relative group">
                <img src={imagePreview} alt="Plant preview" className="mx-auto h-48 w-auto rounded-lg object-cover" />
                {isAnalyzing && (
                     <div className="absolute inset-0 bg-gray-900/80 flex flex-col items-center justify-center rounded-lg">
                        <Loader className="animate-spin text-emerald-400" size={32} />
                        <p className="mt-2 text-sm font-semibold text-white">Analyzing...</p>
                    </div>
                )}
            </div>
        );
    }
    return (
        <div className="text-center px-6 py-10">
            <UploadCloud className="mx-auto h-12 w-12 text-gray-500" />
            <p className="mt-2 text-sm font-medium text-gray-300">
                <span className="font-semibold text-emerald-400">Click to upload</span> or drag and drop
            </p>
            <p className="mt-1 text-xs text-gray-400">PNG, JPG, or WEBP</p>
        </div>
    );
  }

  const isSubmitDisabled = isGenerating || !analysisResult || (diseaseSelection === 'manual_input' && !manualDiseaseName.trim());

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg ring-1 ring-white/10">
      <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-4">
        Step 2: Provide Crop & Soil Details
      </h2>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label 
            htmlFor="file-upload" 
            className="relative block w-full rounded-lg border-2 border-dashed border-gray-600/70 hover:border-emerald-500 transition-colors cursor-pointer bg-gray-900/50"
          >
            {renderUploadState()}
            <input
                id="file-upload"
                name="file-upload"
                type="file"
                className="sr-only"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageChange}
                disabled={isAnalyzing}
            />
          </label>
        </div>

        {imageFile && !analysisResult && !isAnalyzing && (
            <button
              type="button"
              onClick={handleAnalyzeClick}
              disabled={isAnalyzing}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500 disabled:bg-indigo-800/50 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300"
            >
                Diagnose Plant
            </button>
        )}
        
        {analysisResult && (
             <>
                <div className="p-4 bg-gray-900/70 border border-gray-700 rounded-lg text-center">
                    <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                    <p className="font-semibold text-white">Diagnosis Complete</p>
                    <p className="text-sm text-gray-300">
                        <span className="font-medium">{analysisResult.crop}</span> plant with signs of <span className="font-medium">{analysisResult.disease}</span>.
                    </p>
                </div>
                
                {analysisResult.disease !== 'Healthy' && (
                    <>
                        <hr className="border-gray-700/60" />
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Confirm Disease Diagnosis <span className="text-red-400">*</span>
                            </label>
                            <div className="space-y-3 p-4 bg-gray-900/70 border border-gray-700 rounded-lg">
                                <label htmlFor="confirm-ai" className="flex items-center gap-3 p-2 rounded-md transition-colors hover:bg-gray-800/50 cursor-pointer">
                                    <input type="radio" id="confirm-ai" name="diseaseChoice" value="ai_suggestion" checked={diseaseSelection === 'ai_suggestion'} onChange={() => setDiseaseSelection('ai_suggestion')} className="h-4 w-4 text-emerald-600 bg-gray-700 border-gray-600 focus:ring-emerald-500"/>
                                    <Check className="w-5 h-5 text-emerald-400" />
                                    <span>Confirm <span className="font-semibold">{analysisResult.disease}</span></span>
                                </label>

                                <div className="flex items-start gap-3 p-2 rounded-md transition-colors hover:bg-gray-800/50">
                                    <input type="radio" id="confirm-manual" name="diseaseChoice" value="manual_input" checked={diseaseSelection === 'manual_input'} onChange={() => setDiseaseSelection('manual_input')} className="h-4 w-4 mt-1.5 text-emerald-600 bg-gray-700 border-gray-600 focus:ring-emerald-500"/>
                                    <Pencil className="w-5 h-5 text-indigo-400 mt-1.5 flex-shrink-0" />
                                    <div className="flex-grow">
                                        <label htmlFor="confirm-manual" className="cursor-pointer">Specify a different disease</label>
                                        <input
                                            type="text"
                                            value={manualDiseaseName}
                                            onChange={(e) => setManualDiseaseName(e.target.value)}
                                            onClick={() => setDiseaseSelection('manual_input')}
                                            placeholder="e.g., Late Blight"
                                            className="w-full mt-1.5 pl-2 pr-2 py-1 border border-gray-600/50 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition bg-gray-800 text-white placeholder-gray-500 disabled:bg-gray-900/50 disabled:text-gray-500"
                                            disabled={diseaseSelection !== 'manual_input'}
                                        />
                                    </div>
                                </div>
                                <label htmlFor="confirm-healthy" className="flex items-center gap-3 p-2 rounded-md transition-colors hover:bg-gray-800/50 cursor-pointer">
                                    <input type="radio" id="confirm-healthy" name="diseaseChoice" value="healthy" checked={diseaseSelection === 'healthy'} onChange={() => setDiseaseSelection('healthy')} className="h-4 w-4 text-emerald-600 bg-gray-700 border-gray-600 focus:ring-emerald-500"/>
                                    <XCircle className="w-5 h-5 text-red-400" />
                                    <span>The plant is healthy</span>
                                </label>
                            </div>
                        </div>
                    </>
                )}
                
                <hr className="border-gray-700/60" />

                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                        Pest Resistance & Observations (Optional)
                    </label>
                    <div className="space-y-3">
                        <div className="relative">
                            <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                            <input
                                type="text"
                                name="pest-resistance"
                                id="pest-resistance"
                                value={pestResistance}
                                onChange={(e) => setPestResistance(e.target.value)}
                                placeholder="e.g., Resistant to spider mites"
                                className="w-full pl-10 pr-3 py-2 border border-gray-600/50 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition bg-gray-900/70 text-white placeholder-gray-500"
                            />
                        </div>
                         <div className="relative">
                            <ClipboardList className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                            <textarea
                                name="disease-details"
                                id="disease-details"
                                value={diseaseDetails}
                                onChange={(e) => setDiseaseDetails(e.target.value)}
                                placeholder="e.g., Yellow spots, powdery white coating..."
                                rows={2}
                                className="w-full pl-10 pr-3 py-2 border border-gray-600/50 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition bg-gray-900/70 text-white placeholder-gray-500 resize-y"
                            />
                        </div>
                    </div>
                </div>

                <hr className="border-gray-700/60" />

                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                        Soil Health Data (Optional)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <SoilInput icon={<TestTube className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />} name="ph" placeholder="pH (e.g., 6.5)" value={soilHealth.ph} onChange={handleSoilChange} />
                        <SoilInput icon={<span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">N</span>} name="nitrogen" placeholder="Nitrogen (ppm)" value={soilHealth.nitrogen} onChange={handleSoilChange} />
                        <SoilInput icon={<span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">P</span>} name="phosphorus" placeholder="Phosphorus (ppm)" value={soilHealth.phosphorus} onChange={handleSoilChange} />
                        <SoilInput icon={<span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">K</span>} name="potassium" placeholder="Potassium (ppm)" value={soilHealth.potassium} onChange={handleSoilChange} />
                        <SoilInput icon={<Nut className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />} name="organicMatter" placeholder="Organic Matter (%)" value={soilHealth.organicMatter} onChange={handleSoilChange} />
                    </div>
                </div>
            </>
        )}
        
        <button
          type="submit"
          disabled={isSubmitDisabled}
          className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-emerald-500 disabled:bg-emerald-800/50 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300"
        >
          {isGenerating ? 'Generating Plan...' : 'Get Recommendations'}
          <Send className="w-5 h-5 ml-2.5" />
        </button>
      </form>
    </div>
  );
};

export default UserInputForm;