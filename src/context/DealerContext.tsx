"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface DealerInfo {
  id: string;
  name: string;
  shortName: string;
}

export const DEALERS: DealerInfo[] = [
  { id: '783', name: 'Booran Cheltenham Group', shortName: 'Cheltenham Group' },
  { id: '785', name: 'Cranbourne Hyundai & Chery', shortName: 'Cranbourne' },
  { id: '794', name: 'Booran Cheltenham', shortName: 'Cheltenham' },
];

interface DealerContextType {
  dealerId: string;
  setDealerId: (id: string) => void;
  dealerName: string;
  dealerShortName: string;
  dealers: DealerInfo[];
  isGroup: boolean;
  isCranbourne: boolean;
  isCheltenham: boolean;
}

const DealerContext = createContext<DealerContextType>({
  dealerId: '783',
  setDealerId: () => {},
  dealerName: 'Booran Cheltenham Group',
  dealerShortName: 'Cheltenham Group',
  dealers: DEALERS,
  isGroup: true,
  isCranbourne: false,
  isCheltenham: false,
});

export const DealerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dealerId, setDealerIdState] = useState<string>('783');

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const urlDealer = params.get('dealerId');
        if (urlDealer && DEALERS.some(d => d.id === urlDealer)) {
          setDealerIdState(urlDealer);
          localStorage.setItem('neximet_selected_dealer', urlDealer);
          return;
        }
      }
      const saved = localStorage.getItem('neximet_selected_dealer') || localStorage.getItem('absee_selected_dealer');
      if (saved && DEALERS.some(d => d.id === saved)) {
        setDealerIdState(saved);
      }
    } catch (e) {
      // localStorage may not be available during SSR
    }
  }, []);

  const setDealerId = (id: string) => {
    setDealerIdState(id);
    try {
      localStorage.setItem('neximet_selected_dealer', id);
    } catch (e) {}
  };

  const currentDealer = DEALERS.find(d => d.id === dealerId) || DEALERS[0];

  return (
    <DealerContext.Provider
      value={{
        dealerId,
        setDealerId,
        dealerName: currentDealer.name,
        dealerShortName: currentDealer.shortName,
        dealers: DEALERS,
        isGroup: dealerId === '783',
        isCranbourne: dealerId === '785',
        isCheltenham: dealerId === '794',
      }}
    >
      {children}
    </DealerContext.Provider>
  );
};

export const useDealer = () => useContext(DealerContext);
