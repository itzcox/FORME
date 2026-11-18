import type {Instrumentation} from 'next';
import {reportFailure} from '@/lib/monitoring';
export const onRequestError:Instrumentation.onRequestError=async(error,request)=>{
  await reportFailure(request.path,error instanceof Error?error.name:'ServerError');
};
