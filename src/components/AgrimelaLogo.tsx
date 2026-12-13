import React from 'react';

interface AgrimelaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export const AgrimelaLogo: React.FC<AgrimelaLogoProps> = ({
  variant = 'dark',
  size = 'md',
}) => {
  const textColor = variant === 'light' ? 'text-[#FAF7F2]' : 'text-[#201816]';
  const subColor = variant === 'light' ? 'text-[#E7D8CD]' : 'text-[#5A4842]';
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 36 : 30;
  const wordSize =
    size === 'sm' ? 'text-sm tracking-[0.16em]' : size === 'lg' ? 'text-2xl tracking-[0.18em]' : 'text-lg tracking-[0.16em]';

  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-0.5"
      >
        {/* Stylized fruit silhouette */}
        <path
          d="M24 12C31.5 10 38 17.5 34.5 27.5C32 34.5 26.5 37 24 35C21.5 37 16 34.5 13.5 27.5C10 17.5 16.5 10 24 12Z"
          fill="#C93A1D"
        />
        {/* Golden highlight crescent */}
        <path
          d="M19.5 17.5C17 20.5 16.8 25.5 19.2 29.2C20.5 27.2 21.8 22 19.5 17.5Z"
          fill="#F0A841"
        />
        {/* Stem & leaf */}
        <path
          d="M24 12C24.5 8.5 27.5 6 31 5.5C30.2 9 27.5 11.2 24 12Z"
          fill="#6E0F19"
        />
        <path
          d="M23.5 12.5C23.5 9.5 22.8 7 21.2 5.2"
          stroke="#6E0F19"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-display font-semibold leading-none ${wordSize} ${textColor}`}>
        AGRIMELA
      </span>
      <span className={`font-display italic text-[11px] leading-tight mt-0.5 ${subColor}`}>
        Italia
      </span>
    </div>
  );
};
