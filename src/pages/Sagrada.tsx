import { useCallback, useEffect, useState } from 'react';
import { PAGE_TITLE } from '../games/sagrada/ui/church';
import { FailedScreen } from '../games/sagrada/ui/FailedScreen';
import { Walkthrough } from '../games/sagrada/ui/Walkthrough';
import './Sagrada.css';

const Sagrada = () => {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return <div className='sagrada-page'>{failed ? <FailedScreen /> : <Walkthrough onFail={fail} />}</div>;
};

export default Sagrada;
