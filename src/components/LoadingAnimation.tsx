import React, { useState, useEffect } from 'react';
import './LoadingAnimation.css';

const LoadingAnimation = () => {
  const [percentage, setPercentage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPercentage(prev => {
        const next = prev + Math.random() * 15;
        return next > 100 ? 0 : next;
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="loading-animation-container">
      {/* Floating particles */}
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>

      <div className="loader-container">
        <div className="gear-wrapper">
          <div className="pulse-ring"></div>
          <img 
            src="https://i.postimg.cc/X7DDTGmx/gemini-2-5-flash-image-preview-nano-banana-create-me-an-image-o-removebg-preview.png" 
            alt="Loading Gear" 
            className="gear"
          />
        </div>

        <div className="loading-text">
          Loading<span className="dots"></span>
        </div>

        <div className="progress-container">
          <div className="progress-bar"></div>
        </div>

        <div className="percentage">{Math.floor(percentage)}%</div>
      </div>
    </div>
  );
};

export default LoadingAnimation;