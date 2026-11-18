import {database} from './db';
import {variantInput} from './admin';
import {serializable} from './reservations';
import {HttpError} from './requests';
export async function setInventory(input:unknown,actorId:string,db=database()) {
 const data=variantInput.parse(input);
 return serializable(db,async tx=>{
  const key={productId:data.productId,size:data.size,color:data.color};
  const old=await tx.productVariant.findUnique({where:{productId_size_color:key}});
  if(old&&await tx.orderItem.findFirst({where:{variantId:old.id,order:{reservationStatus:'HELD'}}}))throw new HttpError(409,'This variant has reserved stock. Reconcile its pending payments before setting an absolute stock count.');
  const row=await tx.productVariant.upsert({where:{productId_size_color:key},create:data,update:{stock:data.stock,sku:data.sku}});
  await tx.auditLog.create({data:{actorId,action:'STOCK_SET',entityId:row.id,detail:{previous:old?.stock??0,current:row.stock}}});
  return row;
 });
}
