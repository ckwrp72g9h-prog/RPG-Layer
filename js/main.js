if(loadGame()){
 if(S.hp<=0&&!L?.f)show('You are badly hurt and the journey is lost. Half of what you gathered makes it Home.',[['Start again from Home',start]]);
 // A detour already dealt with (saved on the full-pack screen) is not asked about again: the journey carries on.
 else if(TRIP){if(TRIP.phase==='warning')showWarning();else if(TRIP.phase==='travel')showTravel();else if(TRIP.phase==='moving-to-detour')moveToDetour(TRIP.targetIndex??TRIP.i,'Your saved journey resumes.');else if(TRIP.phase==='moving-to-destination')animateToDestination();else if(TRIP.phase==='detour-results')showDetourResults(TRIP.lastDetourMessage);else if(TRIP.phase==='detours'&&TRIP.targetIndex===TRIP.i)showDetourPrompt(TRIP.i,'Your saved journey resumes.');else advanceTrip('Your saved journey resumes.');}
 else if(L&&L.f)fightView(L.f.report||'Your saved fight resumes.');
 else if(L)site('Your saved game has been restored.');
 else home('Your saved game has been restored.');
}else{
 start();
 if(SAVE_PROBLEM)show(SAVE_PROBLEM,[['Continue',()=>home('You are at Home, fed and ready.')]]);
}
window.addEventListener('pagehide',saveGame);
$('abandon-btn').addEventListener('click',abandon);
$('reset-btn').addEventListener('click',()=>{$('settings').open=false;$('reset-box').hidden=false});
$('reset-no').addEventListener('click',()=>{$('reset-box').hidden=true});
$('reset-yes').addEventListener('click',()=>{$('reset-box').hidden=true;try{localStorage.removeItem(SAVE_KEY)}catch(e){}stash=blank();BOARD={};WORLD=null;Object.assign(U,{bow:0,barbs:0,armour:0,shield:0,plate:0,frame:0,pelt:0});delete U.held;start()});
