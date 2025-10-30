// /frontend/src/components/BannerHome.js

import React, { useState, useEffect } from 'react'; // <-- Import useEffect
import { useTranslation } from 'react-i18next';
import { FiSearch, FiTruck } from 'react-icons/fi';
import { IoSparkles } from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';
import { bannerStyles } from '../assets/dummyStyles';
import { getFeatures } from '../assets/Dummy';

// --- STEP 1: Import all your banner images ---
import BannerFood from '../assets/FoodBanner.png';
import BannerFood2 from '../assets/FoodBanner2.png'; // Your new image
import BannerFood3 from '../assets/FoodBanner3.png'; // Your new image
import BannerFood4 from '../assets/FoodBanner4.png'; // Your new image
import BannerFood5 from '../assets/FoodBanner5.png'
import BannerFood6 from '../assets/FoodBanner6.png'
// --- STEP 2: Create an array of the imported images ---
const carouselImages = [BannerFood2, BannerFood4, BannerFood3,BannerFood5,BannerFood6,BannerFood];

const BannerHome = ({ onSearch }) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  // --- STEP 3: Add state to track the current image index ---
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  // --- STEP 4: Set up the timer to switch images every 3 seconds ---
  useEffect(() => {
    const interval = setInterval(() => {
      // Move to the next image, looping back to the start if at the end
      setCurrentIndex((prevIndex) => (prevIndex + 1) % carouselImages.length);
    }, 2000); // 2000 milliseconds = 2 seconds

    // Clean up the interval when the component unmounts to prevent memory leaks
    return () => clearInterval(interval);
  }, []); // The empty array [] ensures this effect runs only once on mount

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedTerm = searchTerm.trim();

    if (trimmedTerm) {
      if (onSearch) {
        const searchWords = trimmedTerm.toLowerCase().split(/\s+/);
        onSearch(searchWords.join(' '));
      } else {
        navigate(`/items?search=${encodeURIComponent(trimmedTerm)}`);
      }
      setSearchTerm('');
    }
  };

  return (
    <div className="relative overflow-hidden pt-16">
      {/* Background gradient */}
      <div className={bannerStyles.backgroundGradient}></div>

      {/* Decorative circles */}
      <div className="hidden sm:block absolute top-6 left-6 w-20 h-20 rounded-full bg-teal-100 opacity-30"></div>
      <div className="hidden md:block absolute bottom-12 right-28 w-32 h-32 rounded-full bg-seafoam-200 opacity-30"></div>
      <div className="hidden lg:block absolute top-1/3 right-1/4 w-16 h-16 rounded-full bg-mint-200 opacity-30"></div>

      <div className="relative z-10 mt-8 sm:mt-10 lg:mt-12 mx-auto px-4 sm:px-6 md:px-8 lg:px-16 py-8 sm:py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
          
          {/* Image on the Left (CAROUSEL) */}
          <div className="relative flex justify-center">
            <div className={`${bannerStyles.imageContainer} aspect-[4/3]`}>
              {/* --- STEP 5: Render the carousel images --- */}
              <div className={`${bannerStyles.imageInner} relative`}> {/* Add 'relative' here */}
                {carouselImages.map((imageSrc, index) => (
                  <img
                    key={index}
                    src={imageSrc}
                    alt={`Carousel slide ${index + 1}`}
                    className={`absolute inset-0 object-cover w-full h-full transition-opacity duration-1000 ease-in-out ${
                      index === currentIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="hidden sm:block absolute -top-4 -right-4 w-20 h-20 rounded-full bg-mint-200 opacity-20"></div>
            <div className="hidden md:block absolute -bottom-4 -left-4 w-28 h-28 rounded-full bg-teal-100 opacity-20"></div>
            <div className="hidden lg:block absolute top-1/4 -left-6 w-20 h-20 rounded-full bg-seafoam-100 opacity-20"></div>
          </div>

          {/* Content on the Right */}
          <div className="text-center md:text-left">
            <div className={bannerStyles.tag}>
              <span className="flex items-center text-sm sm:text-base">
                <FiTruck className="mr-2" /> {t('banner.freeDelivery')}
              </span>
            </div>

            <h1 className={`${bannerStyles.heading} theme-text-maroon`}>
              {t('banner.heading1')}{' '}
              <span className={bannerStyles.headingItalic}>
                {t('banner.heading2')}
              </span>
              <br />{t('banner.heading3')} <span className={bannerStyles.headingItalic}>
                {t('banner.heading4')}
              </span>
            </h1>

            <p className={bannerStyles.paragraph}>
              {t('banner.subheading')}
            </p>

            <form onSubmit={handleSubmit} className={bannerStyles.form}>
              <input
                type="text"
                value={searchTerm}
                onChange={handleSearch}
                placeholder={t('banner.searchPlaceholder')}
                className={bannerStyles.input}
              />
              <button
                type="submit"
                className={bannerStyles.searchButton}
              >
                <FiSearch className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </form>

            {/* AI Recipe Assistant Button */}
            <div className="mt-6 flex justify-center md:justify-start">
              <button
                onClick={() => navigate('/recipe-chatbot')}
                className="group relative inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white font-semibold rounded-full shadow-lg hover:shadow-emerald-500/50 transform hover:scale-105 transition-all duration-300"
              >
                <IoSparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                <span>{t('banner.aiRecipeButton')}</span>
                <div className="absolute -top-2 -right-2 bg-yellow-300 text-xs text-gray-900 font-bold px-2.5 py-1 rounded-full shadow-lg border-2 border-white">
                  {t('banner.newBadge')}
                </div>
              </button>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              {getFeatures(t).map((f, i) => (
                <div
                  key={i}
                  className={bannerStyles.featureItem}
                >
                  <div className="text-teal-600 mb-1">{f.icon}</div>
                  <span className={bannerStyles.featureText}>
                    {f.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default BannerHome;