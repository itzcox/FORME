import {api,HttpError,jobAuthorized} from '@/lib/requests';
import {reconcileReservations} from '@/lib/reconciliation';
export const POST=api(async(req)=>{
  if(!jobAuthorized(req))throw new HttpError(403,'Not authorized');
  return Response.json({orders:await reconcileReservations()});
});
