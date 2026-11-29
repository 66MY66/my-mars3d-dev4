# 5290 前端页面重新构建

页面地址是 `http://192.168.10.15:5290/mars3d/#/`。宿主机 `5290` 对应容器 `mars3d2-frontend` 内部的 `3000`。服务器源码目录是 `/program/Mars3D/mars3d 2/my-mars3d-dev`，这个目录没有挂进容器，只上传文件不会改变页面。

nginx 会把网址里的 `/mars3d/` 去掉，再从 `/usr/share/nginx/html` 读取文件。构建产物必须放在这个根目录。放到 `/usr/share/nginx/html/mars3d` 时，浏览器会看到 nginx 欢迎页。

不要执行 `docker compose up`。项目里的 `docker-compose.yml` 会去启动 `5280`、MySQL、Redis 和 Jeecg，不是这个页面。不要用仓库 Dockerfile 的最终阶段替换正在运行的镜像，那个阶段是 `nginx:1.27.5`，会换掉服务器上正在使用的 nginx 1.29.5 和反代配置。

下面所有命令都在服务器的同一个 Xshell 窗口里执行。每次只粘贴一条，看到预期结果后再执行下一条。第 7 步之前，当前页面不会被切换。

## 每次发布前改标签

把下面的标签换成当天日期。同一天多次发布时增加序号，例如 `20261129-3`。不要复用已经存在的标签，否则会覆盖可回退的旧镜像。

```sh
tag=20261129-3
```

后面的命令都依赖这个变量，所以必须和后续命令在同一个窗口里执行。

## 1. 用 Xftp 上传源码

协议使用 SFTP。右侧目录是 `/program/Mars3D/mars3d 2/my-mars3d-dev`，覆盖同名文件。

必须覆盖：

- `src/` 整个目录，包括 `src/pages/satellite/utils/access-data.ts` 和同目录下的 `.js` 文件
- `public/` 整个目录
- `index.html`
- `vite.config.ts`
- `tsconfig.json`
- `.eslintrc.cjs`
- `.eslintrc.json`

本次如果修改过依赖，再覆盖 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`patches/` 和 `scripts/`。没有修改依赖时不要覆盖这些文件。

不要上传，也不要覆盖服务器上的：

- `node_modules/`、`dist/`。构建会忽略它们。
- `.env`、`.env.production`。生产构建要保留服务器上的地址和 `VITE_BASE_URL=/mars3d/`。
- `Dockerfile`、`nginx.conf`、`nginx.frontend.conf`、`docker-compose.yml`。正在运行的页面使用容器内的 nginx 配置。

上传后确认关键文件存在。没有输出就不要构建：

```sh
find "/program/Mars3D/mars3d 2/my-mars3d-dev/src/pages/satellite/utils" -iname '*access-data*'
```

应看到 `access-data.ts` 和对应的 `.js` 文件。

## 2. 保存当前容器的 nginx 配置

```sh
rm -rf /tmp/mars3d-page && mkdir -p /tmp/mars3d-page/conf.d && docker cp mars3d2-frontend:/etc/nginx/conf.d/. /tmp/mars3d-page/conf.d/
```

应显示 `Successfully copied`，大小通常约 17kB。这条命令只保存配置，不会读取新源码。

## 3. 构建新的前端产物镜像

这一步只把源码编译进一个中间镜像，大约需要五分钟。失败时，5290 上的旧页面仍在运行。

```sh
docker build --target builder -t "mars3d2-frontend:builder-${tag}" "/program/Mars3D/mars3d 2/my-mars3d-dev"
```

结束时应看到 `naming to docker.io/library/mars3d2-frontend:builder-日期标签`。如果停在 `vue-tsc`、`eslint` 或 `Could not resolve`，先在本地修改源码并重新上传，再执行这一条。不要继续后面的步骤。

确认镜像已经生成，并且时间是刚才：

```sh
docker image inspect "mars3d2-frontend:builder-${tag}" --format '{{.Id}} {{.Created}}'
```

## 4. 把新页面放进当前 nginx 镜像

先记录当前容器使用的镜像。新镜像从这个镜像继续制作，从而保留 nginx 1.29.5 和现有反代。

```sh
base=$(docker inspect -f '{{.Config.Image}}' mars3d2-frontend) && echo "$base"
```

`echo` 应打印出一个 `mars3d2-frontend:` 开头的镜像名。

```sh
printf '%s\n' "FROM ${base}" 'COPY conf.d /etc/nginx/conf.d' 'RUN rm -rf /usr/share/nginx/html/*' "COPY --from=mars3d2-frontend:builder-${tag} /app/dist/mars3d /usr/share/nginx/html" > /tmp/mars3d-page/Dockerfile && DOCKER_BUILDKIT=1 docker build -t "mars3d2-frontend:root-${tag}" /tmp/mars3d-page
```

这条命令会清空网站根目录，再把 `dist/mars3d` 里面的内容直接放到 `/usr/share/nginx/html`。不要改成 `/usr/share/nginx/html/mars3d`。

应看到全部步骤 `FINISHED`，以及 `naming to docker.io/library/mars3d2-frontend:root-日期标签`。构建失败时不要替换容器。

## 5. 发布前检查

```sh
docker run --rm --entrypoint sh "mars3d2-frontend:root-${tag}" -c 'ls -l /usr/share/nginx/html/index.html; echo ---; grep -o "<title>[^<]*" /usr/share/nginx/html/index.html; echo ---; grep -o "/mars3d/assets/js/index-[^\"]*\.js" /usr/share/nginx/html/index.html; echo ---; nginx -T 2>/dev/null | grep -c proxy_pass; echo ---; test ! -e /usr/share/nginx/html/mars3d/index.html && echo "page is at html root"'
```

必须同时满足：

- `/usr/share/nginx/html/index.html` 存在，大小是几千字节，不是欢迎页的 615 字节。
- 标题是「地震科学试验场卫星遥感软件」。
- 脚本路径以 `/mars3d/assets/js/index-` 开头，并且和当前线上页面的脚本名不同。
- `proxy_pass` 的数量大于 0。
- 最后一行是 `page is at html root`。

任何一项不符合，都不要执行第 6 步。脚本名没有变化，说明新源码没有进入这次构建，先检查上传目录。

当前线上脚本名可以用这一条查看：

```sh
curl -sS --max-time 10 http://127.0.0.1:5290/mars3d/ | grep -o '/mars3d/assets/js/index-[^"]*\.js'
```

## 6. 替换 5290 容器

```sh
docker stop mars3d2-frontend && docker rename mars3d2-frontend "mars3d2-frontend-bak-${tag}" && docker run -d --name mars3d2-frontend --restart unless-stopped -p 5290:3000 "mars3d2-frontend:root-${tag}"
```

`docker stop` 先打印旧容器名 `mars3d2-frontend`，最后一行是新容器的长编号。命令中途失败时，执行文末的回退命令。

## 7. 检查页面和接口

```sh
curl -sS -D- -o /tmp/mars3d-new-index.html --max-time 10 http://127.0.0.1:5290/mars3d/ && echo "---- title ----" && grep -o '<title>[^<]*' /tmp/mars3d-new-index.html && asset=$(grep -oE '/mars3d/assets/js/[^"]+\.js' /tmp/mars3d-new-index.html | head -n 1) && echo "---- asset ${asset} ----" && curl -sS -I --max-time 10 "http://127.0.0.1:5290${asset}" && echo "---- api ----" && curl -sS -D- -o /dev/null --max-time 15 http://127.0.0.1:5290/api/eoapi/datasets
```

首页应返回 `200`，`Content-Length` 不是 615，标题是「地震科学试验场卫星遥感软件」。JavaScript 应返回 `200`。数据集接口应返回 `200` 和 `application/json`，不能返回网页 HTML。

然后在浏览器打开 `http://192.168.10.15:5290/mars3d/#/`，按 `Ctrl+F5` 强制刷新。

页面、脚本和接口都正常之前，保留 `mars3d2-frontend-bak-日期标签`。确认正常后，旧的备份容器可以以后再清理，不要在这次操作里删除。

## 回退

第 6 步之后，容器没有启动、首页仍是欢迎页，或接口不再返回 JSON 时，在同一个窗口执行：

```sh
docker stop mars3d2-frontend; docker rename mars3d2-frontend "mars3d2-frontend-failed-${tag}"; docker rename "mars3d2-frontend-bak-${tag}" mars3d2-frontend; docker start mars3d2-frontend
```

这会恢复第 6 步之前的容器。
