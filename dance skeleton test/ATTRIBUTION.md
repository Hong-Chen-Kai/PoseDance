# 資料來源、授權與修改說明

本目錄是S5本機研究候選，未公開部署。角色選項為Q版男孩、小熊、白色人體及骨架。RobotExpressive保留於S3/S4研究紀錄，不隨本目錄提供或下載。

## 專案原創角色
Q版男孩與小熊由PoseDance的build_models.py以解析幾何、人工骨架比例及自訂蒙皮權重產生，未取用SMPL人體表面或其蒙皮權重。角色本體的CC0 1.0聲明見[ORIGINAL_MODELS_LICENSE.txt](./licenses/ORIGINAL_MODELS_LICENSE.txt)。此聲明不涵蓋SMPL衍生動畫、參考骨架、AIST++及其他程式。

## AIST++動作標註
Copyright Google LLC。動作標註採CC BY 4.0：
https://google.github.io/aistplusplus_dataset/factsfigures.html
https://creativecommons.org/licenses/by/4.0/
引用：Ruilong Li, Shan Yang, David A. Ross, Angjoo Kanazawa, AI Choreographer: Music Conditioned 3D Dance Generation with AIST++, ICCV 2021。
原始影片來源為AIST Dance Video Database；引用Tsuchida et al., ISMIR 2019。本目錄不提供AIST原始影片及歌曲。
既有修改包含裁切、座標配準、轉場混合、Graph排程及時間映射。Ballet Jazz另採人工接受的第二輪完整呈現修正，來源原始封存保持不變。

## SMPL資料：公開散布待確認
SMPL-Body character animation courtesy of the Max Planck Institute for Intelligent Systems.
引用：Loper et al., SMPL: A Skinned Multi-Person Linear Model, ACM TOG 2015。
官方現行Body條款：https://smpl.is.tue.mpg.de/bodylicense.html
官方Model條款：https://smpl.is.tue.mpg.de/modellicense.html

官方Body條款將固定人體表面、骨架、姿態及動態修正與參數化Model區分，Body採CC BY 4.0。實際本機取得的SMPL v1.1.0附帶較舊的限制條款，且本次包含由該版本產生的矩陣、rest/bind及骨架資料。現行Body條款能否直接適用於本次既有輸出尚需確認；此處不以角色CC0或格式轉換推定已取得公開散布權。

白色人體使用S2固定體型原生SkinnedMesh基本LBS。其靜態表面、拓樸、權重與骨架僅保留於本機research目錄，不納入授權未確認時的公開方案。沒有shape blendshape、207維posedirs、原始模型NPZ/PKL及Forward工具。共享矩陣與骨架備援亦須個別釐清，不能因移除白色人體即自動公開。

## 第三方程式與外部服務
Three.js r170採MIT：
https://github.com/mrdoob/three.js/blob/r170/LICENSE
由esm.sh載入，仍依賴網路CDN。PoseDance自身程式的公開授權不能由角色CC0推定。
YouTube使用官方IFrame Player API，不下載或重新散布影音：
https://developers.google.com/youtube/iframe_api_reference
影片權利及可嵌入性由各權利人與YouTube決定。

## 驗證界線
60 FPS與Float32保持不變；三個角色共用矩陣，骨架備援沿用既有獨立關節資產。基本LBS不是完整SMPL等價呈現。CONTACT_UNVERIFIED、BEAT_PHASE_ALIGNMENT_UNVERIFIED、原足部/指趾/穿透限制及各舞風歷史限制保持有效。Ballet T殘餘抖動為人工可接受，未宣稱完全消除。API時間對齊不代表實體影音延遲量測；一般歌曲自然度仍依實際人工證據。
