import type { LocalizedText } from './types.js';
export interface CountryProfile {id:string; name:LocalizedText; currency:string; decimals:number; calendar:'hijri'|'gregorian'; vatRate:number; trainingOnly:boolean}
export const CountryProfiles:readonly CountryProfile[]=[
 {id:'LY',name:{ar:'ليبيا',en:'Libya'},currency:'LYD',decimals:3,calendar:'hijri',vatRate:0,trainingOnly:true},
 {id:'SA',name:{ar:'السعودية',en:'Saudi Arabia'},currency:'SAR',decimals:2,calendar:'hijri',vatRate:15,trainingOnly:true},
 {id:'AE',name:{ar:'الإمارات',en:'United Arab Emirates'},currency:'AED',decimals:2,calendar:'gregorian',vatRate:5,trainingOnly:true},
 {id:'EG',name:{ar:'مصر',en:'Egypt'},currency:'EGP',decimals:2,calendar:'gregorian',vatRate:14,trainingOnly:true},
 {id:'CUSTOM',name:{ar:'تخصيص يدوي',en:'Custom'},currency:'USD',decimals:2,calendar:'gregorian',vatRate:0,trainingOnly:true}
];
