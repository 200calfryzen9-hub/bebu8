
import React, { useState } from 'react';
import { Cow, BreedingStatus, Settings } from '../types';
import { Search, ChevronRight, Dna } from 'lucide-react';
import { formatDateJP, calculateAge, daysBetween, parseDate } from '../utils/breedingService';

interface CowListProps {
  cows: Cow[];
  onCowClick: (cowId: string) => void;
  settings: Settings;
}

export const CowList: React.FC<CowListProps> = ({ cows, onCowClick, settings }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const filteredCows = cows.filter(cow => {
    const matchesSearch = cow.name.includes(searchTerm) || cow.earTag.endsWith(searchTerm);
    const matchesStatus = filterStatus === 'ALL' || cow.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusLabel = (status: BreedingStatus) => {
     switch (status) {
      case BreedingStatus.EMPTY: return '空胎';
      case BreedingStatus.PREGNANT: return '妊娠';
      case BreedingStatus.CALVING_SOON: return '分娩近';
      case BreedingStatus.INSEMINATED: return '種付±';
      case BreedingStatus.RECOVERY: return '休養';
      default: return status;
    }
  };

  // Logic to determine row styling based on user settings
  const getRowStyle = (cow: Cow) => {
      const today = new Date();
      let bgClass = "bg-white"; // Default
      let borderClass = "border-gray-200";

      // Check Calving related Alerts
      if (cow.expectedCalvingDate) {
          const daysToCalving = daysBetween(parseDate(cow.expectedCalvingDate), today);
          
          // 1. Overdue (Red Border)
          if (daysToCalving < 0) {
              bgClass = "bg-red-50"; // Slightly stronger red background for overdue
              borderClass = "border-red-300 border-2";
              return { bgClass, borderClass };
          }

          // 2. Heifer (First time) Calving Soon - High Priority (Pink)
          // Condition: No last calving date AND within heifer threshold (default 45 days)
          const heiferThreshold = settings.alertHeiferCalvingSoonDays || 45;
          if (!cow.lastCalvingDate && daysToCalving <= heiferThreshold && daysToCalving >= 0) {
              bgClass = "bg-pink-50"; 
              borderClass = "border-pink-300 ring-1 ring-pink-100";
              return { bgClass, borderClass };
          }

          // 3. Standard Calving Soon (Purple)
          if (daysToCalving <= settings.alertCalvingSoonDays && daysToCalving >= 0) {
              bgClass = "bg-purple-50"; 
              borderClass = "border-purple-300 ring-1 ring-purple-100";
              return { bgClass, borderClass };
          }
      }

      // 4. Warning: Long Empty (User configured days)
      if ((cow.status === BreedingStatus.EMPTY || cow.status === BreedingStatus.RECOVERY) && cow.lastCalvingDate) {
          const daysEmpty = daysBetween(today, parseDate(cow.lastCalvingDate));
          if (daysEmpty >= settings.alertEmptyDays) {
              bgClass = "bg-cyan-50";
              borderClass = "border-cyan-300";
              return { bgClass, borderClass };
          }
      }

      return { bgClass, borderClass };
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 pb-20">
      <div className="sticky top-0 bg-white z-10 p-4 shadow-sm border-b border-gray-200">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-3 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="番号(下桁) または 名前検索"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 border-none rounded-lg focus:ring-2 focus:ring-wagyu-500 focus:outline-none font-mono text-lg"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {['ALL', ...Object.values(BreedingStatus)].map((status) => (
                <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        filterStatus === status 
                        ? 'bg-wagyu-700 text-white shadow' 
                        : 'bg-white border border-gray-300 text-gray-600'
                    }`}
                >
                    {status === 'ALL' ? '全て' : getStatusLabel(status as BreedingStatus)}
                </button>
            ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredCows.map(cow => {
            const displayId = cow.earTag.length >= 5 ? cow.earTag.slice(-5) : cow.earTag;
            const { bgClass, borderClass } = getRowStyle(cow);

            return (
              <div
                key={cow.id}
                onClick={() => onCowClick(cow.id)}
                className={`${bgClass} p-4 rounded-xl shadow-sm border ${borderClass} flex justify-between items-center active:bg-gray-100 transition-colors relative overflow-hidden`}
              >
                {/* Status Indicator Bar on Left */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    cow.status === BreedingStatus.PREGNANT ? 'bg-green-500' :
                    cow.status === BreedingStatus.INSEMINATED ? 'bg-blue-400' :
                    cow.status === BreedingStatus.CALVING_SOON ? 'bg-purple-500' :
                    'bg-gray-300'
                }`}></div>

                <div className="flex items-center gap-4 w-full pl-3">
                   
                   <div className="flex-1 min-w-0">
                      {/* Top Row: Ear Tag + Name + Age */}
                      <div className="flex items-center flex-wrap gap-2 mb-2">
                        {/* Normalized font size/weight */}
                        <h3 className="text-xl font-bold text-gray-900 font-mono tracking-tight leading-none">
                            {displayId}
                        </h3>
                        <div className="flex flex-col leading-none ml-1">
                             <span className="text-sm font-bold text-gray-700 truncate mb-0.5">
                                {cow.name}
                            </span>
                            <span className="text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded w-fit">
                                {calculateAge(cow.birthDate)}
                            </span>
                        </div>
                      </div>
                      
                      {/* Middle Row: Pedigree */}
                      <div className="flex items-center gap-2 mb-3 w-fit max-w-full">
                          <Dna size={14} className="text-wagyu-600 flex-shrink-0" />
                          <div className="flex items-center gap-1.5 text-sm font-bold text-gray-600 truncate">
                              <span>{cow.fatherName || '-'}</span>
                              <span className="text-gray-300 font-light text-xs">|</span>
                              <span>{cow.motherFatherName || '-'}</span>
                          </div>
                      </div>

                      {/* Bottom Row: Dates (Large Font) */}
                      <div className="flex flex-wrap items-center gap-4">
                          {/* Expected Calving (If Pregnant) */}
                          {cow.expectedCalvingDate && (
                              <div className="flex flex-col">
                                  <span className="text-[10px] text-gray-400 font-bold uppercase">分娩予定</span>
                                  <span className="text-xl font-bold text-purple-700 leading-none">
                                      {formatDateJP(cow.expectedCalvingDate, 'short')}
                                  </span>
                              </div>
                          )}
                          
                          {/* Last Insemination (If Inseminated or Pregnant) */}
                          {cow.lastInseminationDate && (cow.status === BreedingStatus.INSEMINATED || cow.status === BreedingStatus.PREGNANT) && (
                              <div className="flex flex-col">
                                  <span className="text-[10px] text-gray-400 font-bold uppercase">最終種付</span>
                                  <span className="text-xl font-bold text-blue-700 leading-none">
                                      {formatDateJP(cow.lastInseminationDate, 'short')}
                                  </span>
                              </div>
                          )}

                           {/* Last Calving (If Empty) */}
                           {cow.lastCalvingDate && cow.status === BreedingStatus.EMPTY && (
                              <div className="flex flex-col">
                                  <span className="text-[10px] text-gray-400 font-bold uppercase">前回分娩</span>
                                  <span className="text-xl font-bold text-gray-600 leading-none">
                                      {formatDateJP(cow.lastCalvingDate, 'short')}
                                  </span>
                              </div>
                          )}
                      </div>
                   </div>
                </div>
                <ChevronRight className="text-gray-300 flex-shrink-0 ml-2" size={24} />
              </div>
            );
        })}
      </div>
    </div>
  );
};
