import OpeningStage from './OpeningStage.jsx';
import PurposeStage from './PurposeStage.jsx';
import PermissionStage from './PermissionStage.jsx';
import TheirBusinessStage from './TheirBusinessStage.jsx';
import TheirNeedStage from './TheirNeedStage.jsx';
import ObjectionStage from './ObjectionStage.jsx';
import NextStepStage from './NextStepStage.jsx';
import CloseStage from './CloseStage.jsx';

/** Stage id (backend contract) -> its own slide component. */
export const STAGE_COMPONENTS = {
  opening: OpeningStage,
  purpose: PurposeStage,
  permission: PermissionStage,
  'their-business': TheirBusinessStage,
  'their-need': TheirNeedStage,
  objection: ObjectionStage,
  'next-step': NextStepStage,
  close: CloseStage,
};
