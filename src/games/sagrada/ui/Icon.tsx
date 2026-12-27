// ボタンに使う絵。Lucide (https://lucide.dev, ISC License) から、使う分だけ写してある。

const SHAPES = {
  camera: (
    <>
      <path d='M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z' />
      <circle cx='12' cy='13' r='3' />
    </>
  ),
  map: (
    <>
      <path d='M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z' />
      <path d='M15 5.764v15' />
      <path d='M9 3.236v15' />
    </>
  ),
  moon: (
    <path d='M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401' />
  ),
  sparkles: (
    <>
      <path d='M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z' />
      <path d='M20 2v4' />
      <path d='M22 4h-4' />
      <circle cx='4' cy='20' r='2' />
    </>
  ),
  sun: (
    <>
      <circle cx='12' cy='12' r='4' />
      <path d='M12 2v2' />
      <path d='M12 20v2' />
      <path d='m4.93 4.93 1.41 1.41' />
      <path d='m17.66 17.66 1.41 1.41' />
      <path d='M2 12h2' />
      <path d='M20 12h2' />
      <path d='m6.34 17.66-1.41 1.41' />
      <path d='m19.07 4.93-1.41 1.41' />
    </>
  ),
  sunset: (
    <>
      <path d='M12 10V2' />
      <path d='m4.93 10.93 1.41 1.41' />
      <path d='M2 18h2' />
      <path d='M20 18h2' />
      <path d='m19.07 10.93-1.41 1.41' />
      <path d='M22 22H2' />
      <path d='m16 6-4 4-4-4' />
      <path d='M16 18a4 4 0 0 0-8 0' />
    </>
  ),
  chevron: <path d='m6 9 6 6 6-6' />,
  close: (
    <>
      <path d='M18 6 6 18' />
      <path d='m6 6 12 12' />
    </>
  )
};

export type IconName = keyof typeof SHAPES;

export const Icon = ({ name }: { name: IconName }) => (
  <svg
    className='icon'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    {SHAPES[name]}
  </svg>
);
