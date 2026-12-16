export const ROLES=Object.freeze(["admin","teacher","student"]);
export const PERMISSIONS=Object.freeze({
  admin:Object.freeze(["users.manage","schools.manage","classes.manage","questions.manage","assignments.manage","attempts.read_school","reports.read_school","roles.assign"]),
  teacher:Object.freeze(["classes.read_assigned","classes.manage_assigned","questions.read_published","questions.create_draft","assignments.create","assignments.publish_assigned","attempts.read_assigned_class","reports.read_assigned_class"]),
  student:Object.freeze(["profile.read_self","profile.update_self","classes.read_joined","questions.read_published","assignments.read_published_joined","attempts.create_self","attempts.submit_self","attempts.read_self"])
});
export function hasPermission(role,permission){
  return Object.prototype.hasOwnProperty.call(PERMISSIONS,role)&&PERMISSIONS[role].includes(permission);
}
export function canManageClass(actor,classRecord){
  if(!actor||!classRecord)return false;
  if(actor.role==="admin")return hasPermission(actor.role,"classes.manage");
  return actor.role==="teacher"&&Array.isArray(classRecord.teacherUids)&&classRecord.teacherUids.includes(actor.uid);
}
export function canReadAttempt(actor,attempt,classRecord=null){
  if(!actor||!attempt)return false;
  if(actor.role==="admin")return hasPermission(actor.role,"attempts.read_school");
  if(actor.role==="student")return attempt.studentUid===actor.uid&&hasPermission(actor.role,"attempts.read_self");
  return actor.role==="teacher"&&hasPermission(actor.role,"attempts.read_assigned_class")&&Boolean(classRecord)&&canManageClass(actor,classRecord)&&attempt.classId===classRecord.id;
}
export function canEditAttemptScore(actor){
  return Boolean(actor&&actor.role==="admin"&&hasPermission(actor.role,"attempts.read_school"));
}
