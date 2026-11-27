import React from 'react';

export interface ChanakyaSocialFollowProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  variant?: 'outline' | 'ghost' | 'header';
  showLabels?: boolean;
}

export interface SocialChannel {
  name: string;
  label: string;
  href: string;
  title: string;
  target?: string;
  rel?: string;
  svg: (sizeClass: string) => React.ReactNode;
}

export const CHANAKYA_OFFICIAL_SOCIAL_LINKS: SocialChannel[] = [
  {
    name: 'Facebook',
    label: 'Facebook',
    title: 'Follow Chanakya University on Facebook',
    href: 'https://www.facebook.com/ChanakyaUniversity/',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 1024 1792"
        aria-hidden="true"
      >
        <g transform="translate(0, 1536) scale(1, -1)">
          <path d="M959 1524v-264h-157q-86 0 -116 -36t-30 -108v-189h293l-39 -296h-254v-759h-306v759h-255v296h255v218q0 186 104 288.5t277 102.5q147 0 228 -12z" />
        </g>
      </svg>
    ),
  },
  {
    name: 'Twitter',
    label: 'Twitter / X',
    title: 'Follow Chanakya University on X (Twitter)',
    href: 'https://twitter.com/ChanakyaUni',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    label: 'Instagram',
    title: 'Follow Chanakya University on Instagram',
    href: 'https://www.instagram.com/chanakyauniversity/',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 1792 1792"
        aria-hidden="true"
      >
        <g transform="translate(0, 1536) scale(1, -1)">
          <path d="M1024 640q0 106 -75 181t-181 75t-181 -75t-75 -181t75 -181t181 -75t181 75t75 181zM1162 640q0 -164 -115 -279t-279 -115t-279 115t-115 279t115 279t279 115t279 -115t115 -279zM1270 1050q0 -38 -27 -65t-65 -27t-65 27t-27 65t27 65t65 27t65 -27t27 -65zM768 1270q-7 0 -76.5 0.5t-105.5 0t-96.5 -3t-103 -10t-71.5 -18.5q-50 -20 -88 -58t-58 -88q-11 -29 -18.5 -71.5t-10 -103t-3 -96.5t0 -105.5t0.5 -76.5t-0.5 -76.5t0 -105.5t3 -96.5t10 -103t18.5 -71.5q20 -50 58 -88t88 -58q29 -11 71.5 -18.5t103 -10t96.5 -3t105.5 0t76.5 0.5t76.5 -0.5t105.5 0t96.5 3t103 10t71.5 18.5q50 20 88 58t58 88q11 29 18.5 71.5t10 103t3 96.5t0 105.5t-0.5 76.5t0.5 76.5t0 105.5t-3 96.5t-10 103t-18.5 71.5q-20 50 -58 88t-88 58q-29 11 -71.5 18.5t-103 10t-96.5 3t-105.5 0t-76.5 -0.5zM1536 640q0 -229 -5 -317q-10 -208 -124 -322t-322 -124q-88 -5 -317 -5t-317 5q-208 10 -322 124t-124 322q-5 88 -5 317t5 317q10 208 124 322t322 124q88 5 317 5t317 -5q208 -10 322 -124t124 -322q5 -88 5 -317z" />
        </g>
      </svg>
    ),
  },
  {
    name: 'YouTube',
    label: 'YouTube',
    title: 'Subscribe to Chanakya University on YouTube',
    href: 'https://www.youtube.com/channel/UCxilAW-KmCq3cPMucX6iwAw',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 1792 1792"
        aria-hidden="true"
      >
        <g transform="translate(0, 1536) scale(1, -1)">
          <path d="M971 292v-211q0 -67 -39 -67q-23 0 -45 22v301q22 22 45 22q39 0 39 -67zM1309 291v-46h-90v46q0 68 45 68t45 -68zM343 509h107v94h-312v-94h105v-569h100v569zM631 -60h89v494h-89v-378q-30 -42 -57 -42q-18 0 -21 21q-1 3 -1 35v364h-89v-391q0 -49 8 -73q12 -37 58 -37q48 0 102 61v-54zM1060 88v197q0 73 -9 99q-17 56 -71 56q-50 0 -93 -54v217h-89v-663h89v48q45 -55 93 -55q54 0 71 55q9 27 9 100zM1398 98v13h-91q0 -51 -2 -61q-7 -36 -40 -36q-46 0 -46 69v87h179v103q0 79 -27 116q-39 51 -106 51q-68 0 -107 -51q-28 -37 -28 -116v-173q0 -79 29 -116q39 -51 108 -51q72 0 108 53q18 27 21 54q2 9 2 58zM790 1011v210q0 69 -43 69t-43 -69v-210q0 -70 43 -70t43 70zM1509 260q0 -234 -26 -350q-14 -59 -58 -99t-102 -46q-184 -21 -555 -21t-555 21q-58 6 -102.5 46t-57.5 99q-26 112 -26 350q0 234 26 350q14 59 58 99t103 47q183 20 554 20t555 -20q58 -7 102.5 -47t57.5 -99q26 -112 26 -350zM511 1536h102l-121 -399v-271h-100v271q-14 74 -61 212q-37 103 -65 187h106l71 -263zM881 1203v-175q0 -81 -28 -118q-38 -51 -106 -51q-67 0 -105 51q-28 38 -28 118v175q0 80 28 117q38 51 105 51q68 0 106 -51q28 -37 28 -117zM1216 1365v-499h-91v55q-53 -62 -103 -62q-46 0 -59 37q-8 24 -8 75v394h91v-367q0 -33 1 -35q3 -22 21 -22q27 0 57 43v381h91z" />
        </g>
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    label: 'WhatsApp',
    title: 'Chat with Chanakya University on WhatsApp',
    href: 'https://wa.me/919513227741',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 1792 1792"
        aria-hidden="true"
      >
        <g transform="translate(0, 1536) scale(1, -1)">
          <path d="M985 562q13 0 97.5 -44t89.5 -53q2 -5 2 -15q0 -33 -17 -76q-16 -39 -71 -65.5t-102 -26.5q-57 0 -190 62q-98 45 -170 118t-148 185q-72 107 -71 194v8q3 91 74 158q24 22 52 22q6 0 18 -1.5t19 -1.5q19 0 26.5 -6.5t15.5 -27.5q8 -20 33 -88t25 -75q0 -21 -34.5 -57.5t-34.5 -46.5q0 -7 5 -15q34 -73 102 -137q56 -53 151 -101q12 -7 22 -7q15 0 54 48.5t52 48.5zM782 32q127 0 243.5 50t200.5 134t134 200.5t50 243.5t-50 243.5t-134 200.5t-200.5 134t-243.5 50t-243.5 -50t-200.5 -134t-134 -200.5t-50 -243.5q0 -203 120 -368l-79 -233l242 77q158 -104 345 -104zM782 1414q153 0 292.5 -60t240.5 -161t161 -240.5t60 -292.5t-60 -292.5t-161 -240.5t-240.5 -161t-292.5 -60q-195 0 -365 94l-417 -134l136 405q-108 178 -108 389q0 153 60 292.5t161 240.5t240.5 161t292.5 60z" />
        </g>
      </svg>
    ),
  },
  {
    name: 'Phone',
    label: 'Contact',
    title: 'Chanakya University Contact & Toll Free: +91 8550 8550 92 / +91 9513 2277 41',
    href: 'https://chanakyauniversity.edu.in/contact/',
    target: '_blank',
    rel: 'noopener noreferrer',
    svg: (sizeClass: string) => (
      <svg
        className={sizeClass}
        fill="currentColor"
        viewBox="0 0 1408 1792"
        aria-hidden="true"
      >
        <g transform="translate(0, 1536) scale(1, -1)">
          <path d="M1408 296q0 -27 -10 -70.5t-21 -68.5q-21 -50 -122 -106q-94 -51 -186 -51q-27 0 -53 3.5t-57.5 12.5t-47 14.5t-55.5 20.5t-49 18q-98 35 -175 83q-127 79 -264 216t-216 264q-48 77 -83 175q-3 9 -18 49t-20.5 55.5t-14.5 47t-12.5 57.5t-3.5 53q0 92 51 186q56 101 106 122q25 11 68.5 21t70.5 10q14 0 21 -3q18 -6 53 -76q11 -19 30 -54t35 -63.5t31 -53.5q3 -4 17.5 -25t21.5 -35.5t7 -28.5q0 -20 -28.5 -50t-62 -55t-62 -53t-28.5 -46q0 -9 5 -22.5t8.5 -20.5t14 -24t11.5 -19q76 -137 174 -235t235 -174q2 -1 19 -11.5t24 -14t20.5 -8.5t22.5 -5q18 0 46 28.5t53 62t55 62t50 28.5q14 0 28.5 -7t35.5 -21.5t25 -17.5q25 -15 53.5 -31t63.5 -35t54 -30q70 -35 76 -53q3 -7 3 -21z" />
        </g>
      </svg>
    ),
  },
];

export const ChanakyaSocialFollow: React.FC<ChanakyaSocialFollowProps> = ({
  size = 'md',
  className = '',
  variant = 'outline',
  showLabels = false,
}) => {
  const sizeConfig = {
    sm: {
      button: 'w-7 h-7',
      icon: 'w-3 h-3',
      gap: 'gap-1.5',
    },
    md: {
      button: 'w-8 h-8 sm:w-9 sm:h-9',
      icon: 'w-3.5 h-3.5 sm:w-4 sm:h-4',
      gap: 'gap-2',
    },
    lg: {
      button: 'w-10 h-10',
      icon: 'w-4.5 h-4.5',
      gap: 'gap-2.5',
    },
  }[size];

  // Official site circular border styling:
  // .cu_site_follow li a { border: 1.5px solid #002561; border-radius: 50%; color: #002561; }
  // hover: background #002561, color #fff (or #ac8502)
  const variantClasses = {
    outline:
      'border-[1.5px] border-[#002561] text-[#002561] hover:bg-[#002561] hover:text-white dark:border-blue-400 dark:text-blue-300 dark:hover:bg-chanakya-gold dark:hover:text-chanakya-navy dark:hover:border-chanakya-gold shadow-xs hover:shadow-sm transition-all duration-200',
    header:
      'border-[1.5px] border-[#002561]/80 text-[#002561] hover:bg-[#002561] hover:text-white hover:border-[#002561] dark:border-slate-600 dark:text-slate-300 dark:hover:bg-chanakya-gold dark:hover:text-chanakya-navy dark:hover:border-chanakya-gold transition-all duration-200',
    ghost:
      'text-[#002561] dark:text-slate-300 hover:bg-[#002561]/10 dark:hover:bg-white/10 hover:text-[#002561] transition-colors',
  }[variant];

  return (
    <ul
      className={`cu_site_follow flex items-center ${sizeConfig.gap} list-none m-0 p-0 ${className}`}
      aria-label="Chanakya University Official Social Media Channels"
    >
      {CHANAKYA_OFFICIAL_SOCIAL_LINKS.map((item) => (
        <li key={item.name} className="inline-flex">
          <a
            href={item.href}
            target={item.target || '_blank'}
            rel={item.rel || 'noopener noreferrer'}
            title={item.title}
            aria-label={item.label}
            className={`rounded-full flex items-center justify-center shrink-0 ${sizeConfig.button} ${variantClasses}`}
          >
            {item.svg(sizeConfig.icon)}
            {showLabels && (
              <span className="sr-only sm:not-sr-only sm:ml-2 text-xs font-medium">
                {item.name}
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
};
