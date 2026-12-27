// 3D を表示できないときの画面。

export const FailedScreen = () => (
  <main className='cathedral'>
    <div className='loading failed' role='alert'>
      <div>
        <p>The 3D tour couldn’t load.</p>
        <button type='button' onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    </div>
  </main>
);
