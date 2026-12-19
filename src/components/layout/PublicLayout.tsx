import React from 'react';
import { Outlet } from 'react-router-dom';
import { AtmosphereControlPanel } from '../atmosphere/AtmosphereControlPanel';
import { NeonAtmosphereEngine } from '../atmosphere/NeonAtmosphereEngine';
import { AgeVerificationModal } from '../compliance/AgeVerificationModal';
import { CookieConsentBanner } from '../compliance/CookieConsentBanner';
import { AnnouncementTicker } from './AnnouncementTicker';
import { Footer } from './Footer';
import { MobileStickyBar } from './MobileStickyBar';
import { Navbar } from './Navbar';
import { PageBackBar } from '../ui/PageBackBar';

export function PublicLayout() {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#07070B] text-[#F4F1EA]">
      <NeonAtmosphereEngine />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />
        <AnnouncementTicker />
        <PageBackBar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
      <AtmosphereControlPanel />
      <MobileStickyBar />
      <CookieConsentBanner />
      <AgeVerificationModal />
    </div>
  );
}
