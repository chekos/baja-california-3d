// Back closes what is open instead of leaving the atlas. Each open thing has one step in the browser history.
// This atlas's version of a file proposed for México 3D: https://github.com/CoyStan/mexico-3d/pull/50
const shown=[]
// Steps to give back because something was closed without the Back button, how many are on their way and what follows.
let owed=0,going=0,next=null

function stepBack() {
  going=owed
  if(owed)history.go(-owed)
  else if(next) {
    setTimeout(next)
    next=null
  }
}

addEventListener('popstate',()=>{
  if(!owed)return shown.pop()?.()
  // A dialog reports that it closed a moment later, maybe with another step already on its way.
  owed-=going
  stepBack()
})

/** Call the returned function with true every time the thing is shown and with false every time it is hidden. */
export function closeWithBack(close) {
  return open=>{
    const place=shown.indexOf(close)
    if(open&&place<0) {
      shown.push(close)
      history.pushState(null,'')
    }
    // Back has already taken the step of whatever it closed.
    if(open||place<0)return
    shown.splice(place,1)
    if(!owed++)queueMicrotask(stepBack)
  }
}

/** Closes everything and then opens another page, which a step still on its way would cancel. */
export function leave(open) {
  const waiting=owed
  next=open
  owed+=shown.length
  while(shown.length)shown.pop()()
  if(!waiting)stepBack()
}
