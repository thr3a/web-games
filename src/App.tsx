import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import About from './pages/About';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

const Houdai = lazy(() => import('./pages/Houdai'));
const SubwayRush = lazy(() => import('./pages/SubwayRush'));
const Shikaku = lazy(() => import('./pages/Shikaku'));
const Palm = lazy(() => import('./pages/Palm'));
const PalmDebug = lazy(() => import('./pages/PalmDebug'));
const Shibuya = lazy(() => import('./pages/Shibuya'));
const Sweetland = lazy(() => import('./pages/Sweetland'));
const Sistine = lazy(() => import('./pages/Sistine'));
const Sagrada = lazy(() => import('./pages/Sagrada'));
const Cub = lazy(() => import('./pages/Cub'));
const Illumination = lazy(() => import('./pages/Illumination'));
const IlluminationDebug = lazy(() => import('./pages/IlluminationDebug'));

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/about' element={<About />} />
        <Route
          path='/houdai'
          element={
            <Suspense fallback={<p role='status'>ゲームを読み込んでいます…</p>}>
              <Houdai />
            </Suspense>
          }
        />
        <Route
          path='/subway-rush'
          element={
            <Suspense fallback={<p role='status'>ゲームを読み込んでいます…</p>}>
              <SubwayRush />
            </Suspense>
          }
        />
        <Route
          path='/shikaku'
          element={
            <Suspense fallback={<p role='status'>ゲームを読み込んでいます…</p>}>
              <Shikaku />
            </Suspense>
          }
        />
        <Route
          path='/palm'
          element={
            <Suspense fallback={<p role='status'>ゲームを読み込んでいます…</p>}>
              <Palm />
            </Suspense>
          }
        />
        <Route
          path='/palm-debug'
          element={
            <Suspense fallback={<p role='status'>ゲームを読み込んでいます…</p>}>
              <PalmDebug />
            </Suspense>
          }
        />
        <Route
          path='/shibuya'
          element={
            <Suspense fallback={<p role='status'>シミュレーターを読み込んでいます…</p>}>
              <Shibuya />
            </Suspense>
          }
        />
        <Route
          path='/sweetland'
          element={
            <Suspense fallback={<p role='status'>シミュレーターを読み込んでいます…</p>}>
              <Sweetland />
            </Suspense>
          }
        />
        <Route
          path='/sistine'
          element={
            <Suspense fallback={<p role='status'>礼拝堂を読み込んでいます…</p>}>
              <Sistine />
            </Suspense>
          }
        />
        {Sagrada && (
          <Route
            path='/sagrada'
            element={
              <Suspense fallback={<p role='status'>堂内を読み込んでいます…</p>}>
                <Sagrada />
              </Suspense>
            }
          />
        )}
        <Route
          path='/cub'
          element={
            <Suspense fallback={<p role='status'>ビューアーを読み込んでいます…</p>}>
              <Cub />
            </Suspense>
          }
        />
        <Route
          path='/illumination'
          element={
            <Suspense fallback={<p role='status'>街を読み込んでいます…</p>}>
              <Illumination />
            </Suspense>
          }
        />
        <Route
          path='/illumination-debug/:id?'
          element={
            <Suspense fallback={<p role='status'>イルミネーション案を読み込んでいます…</p>}>
              <IlluminationDebug />
            </Suspense>
          }
        />
        <Route path='*' element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
