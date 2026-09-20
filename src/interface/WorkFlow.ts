export interface Action{
  /**  uuid  */
  id:string;
  imageActionKey:string;
  param?:any;
}
export default interface WorkFlow{
  /** uuid */
  id:string;
  name:string;
  actions:Action[]
}