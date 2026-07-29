// 由于 nodemailer 为按需动态引入（未安装 @types/nodemailer 时也能编译），
// 这里提供最小化模块声明，仅为通过 TypeScript 类型检查。
declare module "nodemailer" {
  const nodemailer: any;
  export = nodemailer;
}
