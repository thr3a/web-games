// 堂内のガイド。ふだんは 3D の上に重ねて開き、3D を表示できないときはページとして見せる。

import type { Ref } from 'react';
import { writeAddress } from './address';
import { CHURCH, GUIDE, GUIDE_VIEWS, type GuideView, guideImage, guideImageSizes } from './guideText';
import { Icon } from './Icon';

type GuideProps = { ref?: Ref<HTMLDialogElement>; onClose: () => void };

const ViewFigure = ({ view, caption }: GuideView) => {
  const isFirst = view === GUIDE_VIEWS[0].view;
  return (
    <figure>
      <img
        width='1344'
        height='800'
        src={guideImage(view)}
        srcSet={guideImageSizes(view)}
        sizes={isFirst ? '(max-width: 1080px) 92vw, 1000px' : '(max-width: 650px) 92vw, 490px'}
        loading={isFirst ? 'eager' : 'lazy'}
        alt={`${CHURCH.name} in 3D. ${caption}`}
      />
      <figcaption>
        <strong>
          <Icon name='footprints' />
          {view}
        </strong>
        {caption}
      </figcaption>
    </figure>
  );
};

const Notes = () => (
  <div className='guide-notes'>
    <section>
      <h2>Inside the architecture</h2>
      <p>{GUIDE.architecture}</p>
    </section>
    <section>
      <h2>About this model</h2>
      <p>{GUIDE.scope}</p>
    </section>
  </div>
);

export const Guide = ({ ref, onClose }: GuideProps) => {
  return (
    <dialog ref={ref} className='interior-guide' aria-labelledby='interior-title'>
      <div className='guide-bar'>
        <button type='button' onClick={onClose}>
          Close guide
        </button>
      </div>
      <article>
        <div className='guide-intro'>
          <p className='guide-location'>{CHURCH.city}</p>
          <h2 id='interior-title'>{CHURCH.name}</h2>
          <p>{GUIDE.intro}</p>
        </div>
        <p className='view-tip'>Select a view to start the walkthrough from there.</p>
        <div className='guide-views'>
          {/* 光と画質は引き継がず、初期値で開き直す */}
          {GUIDE_VIEWS.map(({ view, caption }) => (
            <a key={view} href={`/sagrada${writeAddress({ view, lighting: 'daylight', high: true })}`}>
              <ViewFigure view={view} caption={caption} />
            </a>
          ))}
        </div>
        <Notes />
      </article>
    </dialog>
  );
};

export const GuidePage = () => (
  <main className='interior-guide'>
    <div className='guide-bar'>
      <button type='button' onClick={() => location.reload()}>
        Retry 3D tour
      </button>
    </div>
    <article>
      <div className='guide-intro'>
        <p className='guide-location'>{CHURCH.city}</p>
        <h1 id='interior-title'>{CHURCH.name}</h1>
        <p>{GUIDE.intro}</p>
      </div>
      <p className='view-tip'>The 3D tour couldn’t load. Select a view to see the full image.</p>
      <div className='guide-views'>
        {GUIDE_VIEWS.map(({ view, caption }) => (
          <a key={view} href={guideImage(view)} target='_blank' rel='noopener'>
            <ViewFigure view={view} caption={caption} />
          </a>
        ))}
      </div>
      <Notes />
    </article>
  </main>
);
